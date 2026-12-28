import { SoftwareSigner } from "../approval/software-signer.js";
import { WalletApi } from "../services/wallet-api.js";
import { AutoEarnAlarm } from "../auto-earn-alarm.js";
import { Encoding, WalletState } from "../runtime/extension-and-solana.js";
import { walletEvents } from "../../shared/wallet-metrics.js";
import { JupiterSwapApi } from "../services/jupiter-api.js";
import { MIN_AUTO_EARN_SOL_RESERVE, wellKnownTokens } from "./swap-tokens.js";
import { WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import { AddressScreening } from "../services/address-screening.js";
import { ApprovalWindowManager, EncryptedAccountStore, WalletEncryption } from "./account-and-request-state.js";
import { AutoEarnSettings } from "./settings-and-request-policy.js";
import { sendNotification } from "./notifications.js";
import { signingPolicyMutex } from "./operation-state.js";
import { assertIsInitialised, getWalletState } from "./wallet-access.js";

export async function getAutoEarnSettings({ address }) {
  await assertIsInitialised();
  return AutoEarnSettings.get(address);
}

export async function upsertAutoEarnSettings(request) {
  await assertIsInitialised();
  const { address, config, riskAccepted, sourceViewMode } = request;
  if (riskAccepted !== undefined) await AutoEarnSettings.setRiskAccepted(riskAccepted);

  let previous = null;
  let current = null;
  if (config !== undefined) {
    const hasTokens = Object.keys(config.tokenConfigs).length > 0;
    if (hasTokens && (await EncryptedAccountStore.get(address))?.requiresPassphrase) {
      throw new Error("Auto Earn is unavailable for accounts protected by a BIP-39 passphrase.");
    }
    const update = hasTokens ? await AutoEarnSettings.set(address, config) : await AutoEarnSettings.remove(address);
    ({ previous, current } = update);
  }

  const wasEnabled = previous !== null;
  const enabled = current !== null;
  const previousTokenCount = previous ? Object.keys(previous.tokenConfigs).length : 0;
  const tokenCount = current ? Object.keys(current.tokenConfigs).length : 0;
  await AutoEarnAlarm.reset();
  if (enabled) runAutoEarnDeposits();
  if (config !== undefined && (wasEnabled !== enabled || previousTokenCount !== tokenCount)) {
    WalletMetrics.sendEvent(walletEvents.AUTO_EARN_CHANGED, {
      address,
      previous: { enabled: wasEnabled, token_count: previousTokenCount },
      current: { enabled, token_count: tokenCount },
      view_mode: sourceViewMode,
    });
  }
  return {};
}

export async function depositToken(signer, address, accountLabel, token, outputMint) {
  const order = await JupiterSwapApi.getOrder({
    inputMint: token.id,
    outputMint,
    amount: token.rawAmount,
    taker: address,
    maxSupportedTransactionVersion: 1
  }, undefined, JupiterSwapApi.autoEarnHeader);
  if (order.error || !order.transaction) {
    console.error("Auto earn order failed", token.id, order.error);
    return;
  }
  const signedTransaction = await signingPolicyMutex.runExclusive(async () => {
    const [{ state }, { biometricSigning }] = await Promise.all([
      getWalletState({}), WalletEncryption.getPasskeySettings(),
    ]);
    if (biometricSigning || state !== WalletState.UNLOCKED) throw new Error("Automatic signing is unavailable");
    return signer.signTransaction(order.transaction);
  });
  const execution = await JupiterSwapApi.postExecute({ requestId: order.requestId, signedTransaction }, JupiterSwapApi.autoEarnHeader);
  if (execution.code !== 0) {
    console.error("Auto earn execute failed", token.id, execution);
    return;
  }
  sendNotification({
    title: "Auto Earn Success",
    description: `Deposited ${token.symbol} into Jupiter Lend for ${accountLabel}.`
  });
  await ApprovalWindowManager.notifyAutoEarnDeposit(address, [token.id, outputMint]);
}

export async function runAutoEarnDeposits() {
  try {
    const { state } = await getWalletState({});
    if (state !== WalletState.UNLOCKED || (await WalletEncryption.getPasskeySettings()).biometricSigning ||
        (await AutoEarnSettings.list()).length === 0) return;
    const markets = new Map((await WalletApi.getLendMarkets()).map(market => [market.mint, market]));
    const accounts = (await EncryptedAccountStore.list()).filter(account =>
      !account.requiresPassphrase && (account.type === "mnemonic" || account.type === "standalone"));

    for (const account of accounts) {
      try {
        const { config } = await AutoEarnSettings.get(account.address);
        if (!config) continue;
        const { tokens } = await WalletApi.getHoldings(account.address);
        const deposits = tokens.flatMap(({ id, symbol, rawAmount }) => {
          const rule = config.tokenConfigs[id];
          if (!rule || !markets.has(id)) return [];
          const balance = BigInt(rawAmount);
          const reserve = BigInt(rule.reserveAmount ?? "0");
          const available = id === wellKnownTokens.SOL.id
            ? balance - (reserve > MIN_AUTO_EARN_SOL_RESERVE ? reserve : MIN_AUTO_EARN_SOL_RESERVE)
            : balance;
          if (balance <= BigInt(rule.thresholdAmount) || available <= 0n) return [];
          return [{ id, symbol, rawAmount: available.toString() }];
        });
        if (deposits.length === 0) continue;
        if (await AddressScreening.screen([account.address])) {
          console.error("Auto earn skipped for flagged wallet", account.address);
          continue;
        }

        const privateKey = await WalletEncryption.decrypt(Encoding.unmarshalBase64(account.privateKey));
        let signer;
        try {
          signer = await SoftwareSigner.fromPrivateKey(privateKey);
        } finally {
          privateKey.fill(0);
        }
        for (const deposit of deposits) {
          try {
            await depositToken(signer, account.address, account.label, deposit, markets.get(deposit.id).receiptMint);
          } catch (error) {
            console.error("Auto earn deposit failed", deposit.id, error);
          }
        }
      } catch (error) {
        console.error("Auto earn failed for wallet", account.address, error);
      }
    }
  } catch (error) {
    console.error("Auto earn deposit run failed", error);
  }
}
