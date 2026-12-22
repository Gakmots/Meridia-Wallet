import { AccountDerivation } from "./account-derivation.js";
import { formatPrivateKey64Bytes } from "./private-key-format.js";
import { SoftwareSigner } from "../approval/software-signer.js";
import { englishWordlist, validateMnemonic } from "../vendor/bip39.js";
import { WalletApi } from "../services/wallet-api.js";
import { AutoEarnAlarm } from "../auto-earn-alarm.js";
import { Encoding, SIGNING_REJECTED, WalletState } from "../runtime/extension-and-solana.js";
import {
  address as assertSolanaAddress, compileOffchainMessageV1Envelope, getOffchainMessageV1Encoder, getUtf8Decoder, getUtf8Encoder, isAddress,
} from "../../shared/solana-kit.js";
import { extensionBrowser } from "../runtime/browser.js";
import { AutoLockAlarm, WalletSettings } from "./setup.js";
import { bytesToHex, ed25519 } from "../vendor/key-derivation.js";
import { AddressFlaggedError } from "./address-flagged-error.js";
import { encodeSignInMessage } from "./sign-in-message.js";
import { indexedWalletLabel, maxAddressLabelGraphemes, validateLabel, walletNameError, walletNameKey } from "../../shared/wallet-labels.js";
import { walletEvents } from "../../shared/wallet-metrics.js";
import { WalletRoute } from "../../shared/wallet-routes.js";
import { WALLET_RESET_CONFIRMATION } from "../../shared/wallet-reset.js";
import {
  LEDGER_OFFCHAIN_ENVELOPE_LIMIT, LEDGER_OFFCHAIN_UNSUPPORTED, decodeLedgerSignature,
  ledgerMessageMatches, ledgerSignersMatch,
} from "../approval/ledger-message.js";
import { MessageValidation } from "../approval/message-validation.js";
import { UnsupportedTransactionVersionError } from "../../shared/hardware-transaction-version.js";
import { assertSupportedTransactionVersions, isDurableNonce } from "../approval/transaction-policy.js";
import { JupiterSwapApi } from "../services/jupiter-api.js";
import {
  TickerSitePatterns, isAutoApproveOrigin, isExtensionPage, isExtensionUrl, isJupiterHost, parseHostname,
} from "../services/site-policy.js";
import { TrezorOcmsUnsupportedError } from "../../shared/trezor-error.js";
import { TrezorWallet } from "../services/wallet-api-and-hardware.js";
import { isRecipientsCursor, resemblesAnotherContact } from "./contact-address.js";
import { MIN_AUTO_EARN_SOL_RESERVE, hasPortfolioBalance, tickerSwapSellMint, wellKnownTokens } from "./swap-tokens.js";
import { AutomaticApprovalRisk, WalletMetrics } from "../services/transaction-risk-and-telemetry.js";
import { AddressScreening } from "../services/address-screening.js";
import { TransactionSpendingLimit } from "../services/transaction-spending-limit.js";
import { RuntimeMessenger } from "../messaging/runtime-messenger.js";
import {
  AccountBalanceCache, ApprovalWindowManager, EncryptedAccountStore, PendingMessages,
  PendingTransactions, PopupCache, TriggerAuthTokenStore, TriggerVaultRegistrationStore,
  WalletEncryption,
} from "./account-and-request-state.js";
import { broadcastAccountChanged } from "../messaging/account-changes.js";
import {
  AUTO_EARN_CONCURRENT_DEPOSITS, AUTO_EARN_MAX_RETRIES, AUTO_EARN_RETRY_DELAY_MS,
  AutoApproveSessions, AutoApproveSettings, AutoEarnSettings, ConnectedSites, SearchHistory, JUPITER_ORIGIN,
  MAX_OFFCHAIN_MESSAGE_BYTES, RecentContacts, SavedContacts, TransactionRequest,
} from "./settings-and-request-policy.js";
import { Mutex } from "../vendor/concurrency.js";
import { PassphraseSession } from "../passphrase-session.js";
import { PassphrasePopup } from "../passphrase-popup.js";
import { deriveMnemonicSeed, normalizeMnemonic, normalizePassphrase } from "../../shared/bip39.js";
import { useSoftwareSigner } from "../approval/software-signing.js";
import { assertImportableAccount } from "../wallet-policy.js";

// Recovered subsystem: WalletService. 
class WalletService {
  static #walletMutationMutex = new Mutex();
  static #signingPolicyMutex = new Mutex();
  static #accountSelectionRevision = 0;
  static #passphrases = new PassphraseSession();
  static #passphrasePopup = new PassphrasePopup();

  static async previewMnemonicImport({ mnemonic, passphrase, path, limit = 20 }) {
    const phrase = this.validateMnemonicImport(mnemonic);
    if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error("Invalid account preview limit.");
    const seed = await deriveMnemonicSeed(phrase, passphrase);
    const candidates = [];
    try {
      if (path) {
        candidates.push({ path, derivationType: "slip10" });
      } else {
        for (const type of ["current", "legacy", "ledger-live", "backpack-legacy", "bip32"]) {
          for (let index = type === "backpack-legacy" ? 1 : 0; index < limit; index++) {
            candidates.push({
              path: AccountDerivation.getDerivationPath({ type, index }),
              derivationType: type === "bip32" ? "bip32" : "slip10",
            });
          }
        }
        candidates.push({ path: AccountDerivation.getDerivationPath({ type: "root" }), derivationType: "slip10" });
      }
      const accounts = [];
      const seen = new Set();
      for (const candidate of candidates) {
        const privateKey = AccountDerivation.deriveFromSeed(seed, candidate.path, candidate.derivationType);
        try {
          const { address } = await SoftwareSigner.fromPrivateKey(privateKey);
          if (!seen.has(address)) {
            seen.add(address);
            accounts.push({ address, ...candidate });
          }
        } finally {
          privateKey.fill(0);
        }
      }
      return { accounts };
    } finally {
      seed.fill(0);
    }
  }
  static validateMnemonicImport(mnemonic) {
    const phrase = normalizeMnemonic(mnemonic);
    if (!validateMnemonic(phrase, englishWordlist)) throw new Error("Invalid BIP-39 words or checksum.");
    return phrase;
  }
  static async deriveMnemonicPrivateKey(mnemonic, passphrase, { path, derivationType }) {
    const seed = await deriveMnemonicSeed(mnemonic, passphrase);
    try {
      return AccountDerivation.deriveFromSeed(seed, path, derivationType);
    } finally {
      seed.fill(0);
    }
  }
  static async importDerivedMnemonic(request) {
    const mnemonic = this.validateMnemonicImport(request.mnemonic);
    const passphrase = normalizePassphrase(request.passphrase);
    const privateKey = await this.deriveMnemonicPrivateKey(mnemonic, passphrase, request);
    try {
      const { address } = await SoftwareSigner.fromPrivateKey(privateKey);
      if (address !== request.address) throw new Error("The seed phrase or passphrase does not match the selected account.");
      await this.assertNotFlagged([address]);
      if (request.password) await WalletEncryption.unlock(request.password);
      else await this.assertIsUnlocked();
      const mnemonicBytes = new TextEncoder().encode(mnemonic);
      try {
        const record = {
          type: "mnemonic", label: request.label, address,
          path: request.path, derivationType: request.derivationType,
          mnemonic: Encoding.marshalBase64(await WalletEncryption.encrypt(mnemonicBytes)),
        };
        if (passphrase.length) record.requiresPassphrase = true;
        else {
          record.privateKey = Encoding.marshalBase64(await WalletEncryption.encrypt(privateKey));
          record.mfp = AccountDerivation.getFingerprint(mnemonic);
        }
        await EncryptedAccountStore.append(record);
      } finally {
        mnemonicBytes.fill(0);
      }
      await ApprovalWindowManager.updateIcon(false);
      WalletMetrics.recordWalletAdded({ type: "mnemonic", address });
      return { address };
    } finally {
      privateKey.fill(0);
    }
  }
  static withSoftwareSigner(account, operation, options) {
    return useSoftwareSigner({
      encryption: WalletEncryption,
      decodeBase64: value => Encoding.unmarshalBase64(value),
      createSigner: key => SoftwareSigner.fromPrivateKey(key),
      derivePrivateKey: (mnemonic, passphrase, record) => this.deriveMnemonicPrivateKey(mnemonic, passphrase, record),
      assertUnlocked: () => this.assertIsUnlocked(),
      session: this.#passphrases,
      requestPassphrase: (address, signal) => this.#passphrasePopup.request({
        browser: extensionBrowser, messenger: RuntimeMessenger, isExtensionPage, address, signal,
      }),
    }, account, operation, options);
  }

  static async verifyBiometricSigning(enable = false) {
    const result = await ApprovalWindowManager.runPasskeyPopup({ verify: true });
    if (!result.success || typeof result.prfOutput !== "string") {
      throw new Error(result.error ?? "Biometric confirmation was cancelled.");
    }
    const secret = Encoding.unmarshalBase64(result.prfOutput);
    try {
      await WalletEncryption.verifyPasskeyAssertion(secret, enable);
    } finally {
      secret.fill(0);
    }
  }

  static async signWithSoftwareSigner(account, operation, options, autoApproval) {
    return this.#signingPolicyMutex.runExclusive(async () => {
      if (autoApproval && !await this.isAutoApproveSessionCurrent(autoApproval)) {
        throw new Error("The Auto Approve session ended. Review the request again.");
      }
      if ((await WalletEncryption.getPasskeySettings()).biometricSigning) {
        await this.verifyBiometricSigning();
      }
      return this.withSoftwareSigner(account, operation, options);
    });
  }

  static async setBiometricSigning({ enabled, password }) {
    return this.#signingPolicyMutex.runExclusive(async () => {
      await this.assertIsUnlocked();
      if (enabled === true) {
        if (!(await WalletEncryption.getPasskeySettings()).passkeyCredentialId) {
          throw new Error("Set up Biometric Unlock first.");
        }
        await this.verifyBiometricSigning(true);
      } else if (enabled === false && typeof password === "string") {
        await WalletEncryption.verifyPassword(password);
        await WalletEncryption.disableBiometricSigning();
      } else {
        throw new Error("Invalid Biometric Signing preference.");
      }
      await AutoApproveSessions.clear();
      return {};
    });
  }

  static signingPassphraseApproval(account) {
    if (!account.requiresPassphrase) return;
    return async (passphrase, approvalSignal) => {
      if (passphrase === undefined && this.#passphrases.has(account.address)) return;
      await this.withSoftwareSigner(account, () => {}, { passphrase, approvalSignal });
    };
  }

  static toWalletStandardAccount(account, disableHardwareSignMessage) {
    const {
      address: address,
      label: label
    } = account;
    switch (account.type) {
      case "ledger":
      case "trezor":
        return {
          address: address,
          label: label,
          ...(disableHardwareSignMessage && {
            supportsSignMessage: !1
          }),
          supportsSignOffchainMessage: !0
        };
      case "standalone":
      case "mnemonic":
        return {
          address: address,
          label: label,
          supportsSignOffchainMessage: !0
        };
      case "keystone":
      case "readonly":
        return {
          address: address,
          label: label
        };
    }
  }
  static assertValidOffchainSignature(signature, message, publicKey, errorMessage) {
    if (signature.length !== 64 || !ed25519.verify(signature, message, publicKey)) throw new Error(errorMessage);
  }
  static async assertIsInitialised() {
    const {
      state: state
    } = await this.getWalletState({});
    if (state === WalletState.CLEAN) throw new Error("A wallet must be created or imported first");
  }
  static async assertIsUnlocked() {
    const {
      state: state
    } = await this.getWalletState({});
    if (state !== WalletState.UNLOCKED) throw new Error("unauthorized");
  }
  static async assertIsConnectedOrigin(origin) {
    if (origin === new URL(extensionBrowser.runtime.getURL("")).origin) return;
    const hostname = parseHostname(origin);
    if (!hostname) throw new Error(`Invalid origin: ${origin}`);
    if (!(await ConnectedSites.validate(hostname))) throw new Error(`Wallet is not connected to ${origin}`);
  }
  static getAutoApproveConfigKey(origin) {
    return {
      "jup.ag": "jupiterAutoApprove",
      "vote.jup.ag": "jupiterAutoApprove",
      "lock.jup.ag": "jupiterAutoApprove",
      "verified.jup.ag": "jupiterAutoApprove",
      "www.meteora.ag": "meteoraAutoApprove",
      "app.meteora.ag": "meteoraAutoApprove",
      "orbmarkets.io": "orbAutoApprove"
    }[parseHostname(origin)];
  }
  static async getAutoApproveContext(origin, sender, address) {
    if (sender.frameId !== 0 || !origin.startsWith("https://")) return;
    const key = this.getAutoApproveConfigKey(origin);
    if (!key) return;
    const [settings, passkey, { state }] = await Promise.all([
      AutoApproveSettings.get(), WalletEncryption.getPasskeySettings(), this.getWalletState({}),
    ]);
    if (!settings[key] || passkey.biometricSigning || state !== WalletState.UNLOCKED ||
        !await this.isSelectedSigner(address)) return;
    const minutes = settings.sessionMinutes;
    const { revision, active } = await AutoApproveSessions.status(origin, address, minutes);
    return {
      origin, address, minutes, revision, active, perTxUsd: settings.perTxUsd, dailyUsd: settings.dailyUsd,
      shouldNotify: settings.autoApproveNotifications,
    };
  }

  static async isAutoApproveSessionCurrent(approval, requireActive = true) {
    const current = await this.getAutoApproveContext(approval.origin, { frameId: 0 }, approval.address);
    return !!current && (!requireActive || current.active) && current.revision === approval.revision &&
      current.minutes === approval.minutes && current.perTxUsd === approval.perTxUsd && current.dailyUsd === approval.dailyUsd;
  }

  static async getAutoApproveSettingsForTransactions(origin, sender, transactions, address) {
    if (transactions.some(isDurableNonce)) return { mode: "manual" };
    const context = await this.getAutoApproveContext(origin, sender, address);
    if (!context) return { mode: "manual" };
    const [amount, verdict] = await Promise.all([
      TransactionSpendingLimit.estimateOutflow(transactions, address),
      AutomaticApprovalRisk.verdict(origin, transactions, address),
    ]);
    if (amount === null || verdict !== "clear" || !await this.isAutoApproveSessionCurrent(context, false)) {
      return { mode: "manual" };
    }
    const assessment = await AutoApproveSessions.assess({ ...context, amount });
    return { ...context, ...assessment, amount };
  }

  static shouldAutoConnect(origin, sender) {
    return isAutoApproveOrigin(origin) && sender.frameId === 0;
  }
  static async isSelectedSigner(address) {
    const [{
      accounts: accounts
    }, {
      selectedAccountIdx: selectedAccountIndex
    }] = await Promise.all([this.listAccounts(), WalletSettings.get()]);
    return address === accounts[selectedAccountIndex]?.address;
  }
  static async assertCanSignForAccount(origin, signerAddress) {
    const extensionOrigin = new URL(extensionBrowser.runtime.getURL("")).origin;
    if (!(origin === extensionOrigin || origin === JUPITER_ORIGIN || (await this.isSelectedSigner(signerAddress)))) throw new Error("The requested signer is not the selected account");
  }
  static async assertSignerNotFlagged(origin, screening) {
    const flaggedAddress = await screening;
    if (flaggedAddress) throw isExtensionUrl(origin) ? new AddressFlaggedError(flaggedAddress) : (await ApprovalWindowManager.promptForUserApproval({
      requestId: crypto.randomUUID(),
      origin: origin,
      path: WalletRoute.APPROVE_BLOCKED(flaggedAddress)
    }), new Error("unauthorized"));
  }
  static async assertNotFlagged(addresses) {
    const flaggedAddress = await AddressScreening.screen(addresses);
    if (flaggedAddress) throw new AddressFlaggedError(flaggedAddress);
  }
  static seedAddresses(accounts, fingerprint) {
    return accounts.flatMap(r => "mfp" in r && r.mfp === fingerprint ? [r.address] : []);
  }
  static sendNotification(notification) {
    return extensionBrowser.notifications.create({
      type: "basic",
      iconUrl: "/icon/128.png",
      title: notification.title,
      message: notification.description
    });
  }
  static async getWalletState(_request) {
    return (await WalletEncryption.get()) ? {
      state: WalletState.UNLOCKED
    } : (await EncryptedAccountStore.list()).length === 0 ? {
      state: WalletState.CLEAN
    } : {
      state: WalletState.LOCKED
    };
  }
  static async import(request) {
    return this.#walletMutationMutex.runExclusive(() => this.importAccount(request));
  }

  static async importAccount(request) {
    assertImportableAccount(request?.type);
    if ("address" in request && !isAddress(request.address)) throw new Error("Invalid account address");
    if (request.type === "mnemonic" && (request.derivationType !== undefined || request.passphrase !== undefined)) {
      return this.importDerivedMnemonic(request);
    }
    if ("privateKey" in request) {
      const { length } = Encoding.unmarshalBase64(request.privateKey);
      if (length !== 32) throw new Error(`Private key of length 32 expected (received ${length})`);
    }

    const fingerprint = request.type === "mnemonic" ? AccountDerivation.getFingerprint(request.mnemonic) : undefined;
    if (request.type !== "mnemonic_existing" && request.type !== "readonly") {
      const address = "address" in request
        ? request.address
        : (await SoftwareSigner.fromPrivateKey(Encoding.unmarshalBase64(request.privateKey))).address;
      const seedFingerprint = request.type === "keystone" ? request.mfp : fingerprint;
      const related = seedFingerprint ? this.seedAddresses(await EncryptedAccountStore.list(), seedFingerprint) : [];
      await this.assertNotFlagged([address, ...related]);
    }

    if (request.password) await WalletEncryption.unlock(request.password);
    else await this.assertIsUnlocked();
    await ApprovalWindowManager.updateIcon(false);

    const { type, source } = request;
    const label = source === "jupiter_sync" ? await this.#uniqueSyncLabel(request.label) : request.label;
    let record;
    switch (type) {
      case "ledger":
      case "trezor":
        record = { type, label, address: request.address, path: request.path };
        break;
      case "keystone":
        record = { type, label, address: request.address, path: request.path, mfp: request.mfp };
        break;
      case "readonly":
        record = { type, label, address: request.address };
        break;
      case "standalone":
      case "mnemonic": {
        const bytes = Encoding.unmarshalBase64(request.privateKey);
        const { address } = await SoftwareSigner.fromPrivateKey(bytes);
        const encryptedKey = await WalletEncryption.encrypt(bytes);
        if (type === "standalone") {
          record = { type, label, address, privateKey: Encoding.marshalBase64(encryptedKey) };
        } else {
          const encryptedMnemonic = await WalletEncryption.encrypt(getUtf8Encoder().encode(request.mnemonic));
          record = {
            type, label, address, privateKey: Encoding.marshalBase64(encryptedKey), path: request.path,
            mnemonic: Encoding.marshalBase64(encryptedMnemonic), mfp: fingerprint,
          };
        }
        break;
      }
      case "mnemonic_existing":
        record = await this.#deriveExistingMnemonicAccount(request);
        break;
      default:
        return;
    }
    await EncryptedAccountStore.append(record);
    WalletMetrics.recordWalletAdded({ type, address: record.address, source });
    return { address: record.address };
  }

  static async #uniqueSyncLabel(label) {
    const proposed = walletNameError(label) ? "Synced Wallet" : label.trim();
    const names = new Set((await EncryptedAccountStore.list()).map(account => walletNameKey(account.label)));
    let index = 0;
    let candidate = proposed;
    while (names.has(walletNameKey(candidate))) candidate = indexedWalletLabel(proposed, ++index);
    return candidate;
  }

  static async #deriveExistingMnemonicAccount({ mfp, label, customDerivationPath }) {
    const accounts = await EncryptedAccountStore.list();
    const mnemonicRecord = accounts.find(account =>
      account.type === "mnemonic" && !account.requiresPassphrase && account.mfp && account.mfp === mfp);
    const encryptedMnemonic = mnemonicRecord?.mnemonic;
    if (!encryptedMnemonic) throw new Error(`Mnemonic with fingerprint ${mfp} not found`);

    const seedBytes = await WalletEncryption.decrypt(Encoding.unmarshalBase64(encryptedMnemonic));
    const mnemonic = getUtf8Decoder().decode(seedBytes);
    const derivation = customDerivationPath
      ? { type: "custom", path: customDerivationPath }
      : {
        type: "current",
        index: 1 + Math.max(...accounts.map(account => account.type === "mnemonic" && account.mfp === mfp
          ? AccountDerivation.parseIndex(account.path) : -1)),
      };
    const { privateKey, path } = AccountDerivation.derive(mnemonic, derivation);
    const { address } = await SoftwareSigner.fromPrivateKey(privateKey);
    await this.assertNotFlagged([address, ...this.seedAddresses(accounts, mfp)]);
    const encryptedKey = await WalletEncryption.encrypt(privateKey);
    return { type: "mnemonic", label, address, privateKey: Encoding.marshalBase64(encryptedKey), path, mnemonic: encryptedMnemonic, mfp };
  }

  static async export(request) {
    await this.assertIsUnlocked();
    const account = (await EncryptedAccountStore.list()).find(a => a.address === request.address);
    if (!account) throw new Error("Failed to find key with address " + request.address);
    if (account.type !== "mnemonic" && account.type !== "standalone") throw new Error("Hardware wallets cannot be exported");
    await WalletEncryption.verifyPassword(request.password);
    const privateKey = await this.withSoftwareSigner(account, (_, privateKey) => formatPrivateKey64Bytes(privateKey, request.address), { purpose: "export" });
    if (account.type === "standalone") return {
      type: "standalone",
      privateKey: privateKey
    };
    const mnemonic = getUtf8Decoder().decode(await WalletEncryption.decrypt(Encoding.unmarshalBase64(account.mnemonic)));
    return {
      type: "mnemonic",
      privateKey: privateKey,
      mnemonic: mnemonic,
      path: account.path
    };
  }
  static async unlock({ password }) {
    if (password) {
      await this.assertIsInitialised();
      await WalletEncryption.unlock(password);
    } else {
      await this.assertIsUnlocked();
    }
    await this.#onUnlocked();
    return {};
  }

  static async #onUnlocked() {
    await ApprovalWindowManager.updateIcon(false);
    ApprovalWindowManager.notifyWalletLockStateChanged();
    this.runAutoEarnDeposits();
  }

  static async verifyPassword({ password }) {
    await this.assertIsInitialised();
    await WalletEncryption.verifyPassword(password);
    return {};
  }
  static async registerPasskey(request) {
    await this.assertIsUnlocked();
    await WalletEncryption.verifyPassword(request.password);
    const prfOutput = Encoding.unmarshalBase64(request.prfOutput);
    try {
      await WalletEncryption.enablePasskey({
        credentialId: request.credentialId,
        kdfSalt: request.kdfSalt,
        secret: prfOutput
      });
    } finally {
      prfOutput.fill(0);
    }
    WalletMetrics.sendEvent(walletEvents.BIOMETRIC_CHANGED, {
      enabled: true,
      source: request.source
    });
    return {};
  }
  static async registerPasskeyViaPopup(request) {
    await this.assertIsUnlocked();
    await WalletEncryption.verifyPassword(request.password);
    const result = await ApprovalWindowManager.runPasskeyPopup();
    if (!result.success) return result;
    await WalletEncryption.verifyPassword(request.password);
    const prfOutput = Encoding.unmarshalBase64(result.prfOutput);
    try {
      await WalletEncryption.enablePasskey({
        credentialId: result.credentialId,
        kdfSalt: result.kdfSalt,
        secret: prfOutput
      });
    } finally {
      prfOutput.fill(0);
    }
    WalletMetrics.sendEvent(walletEvents.BIOMETRIC_CHANGED, {
      enabled: true,
      source: request.source
    });
    return {
      success: true,
      credentialId: result.credentialId
    };
  }
  static async unlockWithPasskey({
    prfOutput: encodedPrfOutput
  }) {
    await this.assertIsInitialised();
    const prfOutput = Encoding.unmarshalBase64(encodedPrfOutput);
    try {
      await WalletEncryption.unwrapFromPasskey(prfOutput);
    } finally {
      prfOutput.fill(0);
    }
    await this.#onUnlocked();
    return {};
  }
  static async removePasskey(request) {
    await this.assertIsUnlocked();
    await WalletEncryption.verifyPassword(request.password);
    const { wasEnabled } = await WalletEncryption.disablePasskey();
    if (wasEnabled) {
      WalletMetrics.sendEvent(walletEvents.BIOMETRIC_CHANGED, {
        enabled: false,
        source: request.source
      });
    }
    return {};
  }
  static async lock(_request) {
    ApprovalWindowManager.cancelPendingPasskeyPopup();
    this.#passphrases.clear();
    await Promise.all([
      WalletEncryption.lock(),
      TriggerAuthTokenStore.clearAll(),
      TriggerVaultRegistrationStore.clearAll(),
      AutoApproveSessions.clear(),
    ]);
    await ApprovalWindowManager.updateIcon(true);
    ApprovalWindowManager.notifyWalletLockStateChanged();
    return {};
  }
  static async connect(request, sender) {
    const { state } = await this.getWalletState({});
    const hostname = parseHostname(request.origin);
    const disableHardwareSignMessage = isJupiterHost(hostname);
    if (state === WalletState.CLEAN) {
      if (!request.silent) {
        await extensionBrowser.tabs.create({ url: `popup.html#${WalletRoute.ONBOARD}`, active: true });
      }
      return { accounts: [] };
    }
    const alreadyConnected = await ConnectedSites.validate(hostname ?? "") && sender.frameId === 0;
    if (!alreadyConnected && request.silent) return { accounts: [] };
    let approvedAddress;
    if (!alreadyConnected && !this.shouldAutoConnect(request.origin, sender)) {
      const { selectedAddress } = await this.getAccounts({});
      if (!selectedAddress) throw new Error("No wallet selected");
      const { isApproved, address } = await ApprovalWindowManager.promptForUserApproval({
        requestId: crypto.randomUUID(),
        origin: request.origin,
        path: WalletRoute.APPROVE_CONNECT,
        account: selectedAddress,
      });
      if (!isApproved || !address) throw new Error("User rejected the connection");
      approvedAddress = address;
    }
    const [{ accounts }, { selectedAccountIdx }] = await Promise.all([this.listAccounts(), WalletSettings.get()]);
    const standardAccounts = accounts.map(account => this.toWalletStandardAccount(account, disableHardwareSignMessage));
    const selectedAccount = standardAccounts[selectedAccountIdx];
    if (!selectedAccount || approvedAddress && approvedAddress !== selectedAccount.address) {
      throw new Error("The selected wallet changed. Review the connection again.");
    }
    const screening = AddressScreening.screen([selectedAccount.address]);
    if (!request.silent) {
      await this.assertSignerNotFlagged(request.origin, screening);
    } else if (await screening) {
      return { accounts: [] };
    }
    await ConnectedSites.append(hostname ?? "");
    const additionalAccounts = hostname === "jup.ag"
      ? standardAccounts.filter(account => account.address !== selectedAccount.address)
      : [];
    return { accounts: [selectedAccount, ...additionalAccounts] };
  }
  static async disconnect(_request) {
    return {};
  }
  static async signAndSendTransactions(request, sender) {
    const { origin, signerAddress, transactions } = request;
    const supportedChain = chain => chain === "solana:mainnet" || chain === "solana:devnet";
    if (!Array.isArray(transactions) || transactions.length === 0 ||
        !transactions.every(entry => typeof entry?.transaction === "string" && supportedChain(entry.chain))) {
      throw new Error("invalid sign and send request");
    }

    await Promise.all([this.assertIsInitialised(), this.assertIsConnectedOrigin(origin)]);
    await this.assertCanSignForAccount(origin, signerAddress);

    const signingRequest = {
      origin, signerAddress, transactions: transactions.map(({ transaction }) => transaction),
    };
    TransactionRequest.sanitise(signingRequest, signerAddress);
    if (signingRequest.transactions.length !== transactions.length) {
      throw new Error("invalid sign and send request");
    }
    const { signedTransactions } = await this.signTransactions(signingRequest, sender);
    if (signedTransactions.length !== transactions.length) {
      throw new Error("invalid signed transaction response");
    }
    const broadcasts = await Promise.all(signedTransactions.map((transaction, index) => {
      const network = transactions[index].chain === "solana:mainnet" ? "mainnet" : "devnet";
      return WalletApi.postBroadcast(transaction, network);
    }));
    return { signatures: broadcasts.map(({ signature }) => signature) };
  }
  static async signTransactions(request, sender) {
    await Promise.all([this.assertIsInitialised(), this.assertIsConnectedOrigin(request.origin)]);
    await this.assertCanSignForAccount(request.origin, request.signerAddress);

    const sanitizedRequest = TransactionRequest.sanitise(request, request.signerAddress);
    const requestId = crypto.randomUUID();
    const signingBatchId = crypto.randomUUID();
    const account = await EncryptedAccountStore.mustGet(request.signerAddress);
    const screening = AddressScreening.screen([account.address]);
    const hardwareAccount = ["ledger", "keystone", "trezor"].includes(account.type);
    assertSupportedTransactionVersions(sanitizedRequest, account.type);
    if (request.refreshBlockhash && (request.transactions.length !== 1 || !hardwareAccount)) {
      throw new Error("Blockhash refresh requires a single hardware transaction");
    }

    const approval = { requestId, origin: request.origin, path: WalletRoute.APPROVE_TRANSACTION };
    const pending = { type: account.type, signerAddress: account.address, transactions: request.transactions };

    function recordSignatures(signatures, viewMode, refreshed = false) {
      return Promise.all(signatures.map((signature, index) => WalletMetrics.recordTransactionSigned({
        origin: request.origin,
        walletType: account.type,
        signerAddress: account.address,
        signingBatchId,
        transaction: refreshed ? signature : request.transactions[index],
        signedTransaction: signature,
        viewMode,
      })));
    }

    if (account.type === "readonly") {
      PendingTransactions.register(requestId, pending);
      await ApprovalWindowManager.promptForUserApproval(approval);
      throw new Error("Account is read-only and cannot sign transactions");
    }

    if (hardwareAccount) {
      const { type, path } = account;
      PendingTransactions.register(requestId, {
        ...pending,
        signerAddress: type === "ledger" ? account.address : request.signerAddress,
        refreshBlockhash: request.refreshBlockhash,
        path,
        ...(type === "keystone" && { mfp: account.mfp }),
        ...(type === "trezor" && { devicePrepared: request.devicePrepared }),
      });
      const { isApproved, signatures, viewMode, lastValidBlockHeight, v1Unsupported } = await ApprovalWindowManager.promptForUserApproval({
        ...approval,
        forcePopup: request.forcePopup ?? false,
      });
      if (v1Unsupported && sanitizedRequest.some(({ version }) => version === 1)) {
        throw new UnsupportedTransactionVersionError();
      }
      if (!isApproved || !signatures) throw new Error(SIGNING_REJECTED);
      await this.assertSignerNotFlagged(request.origin, screening);
      await recordSignatures(signatures, viewMode, request.refreshBlockhash);
      return { signedTransactions: signatures, lastValidBlockHeight };
    }

    if (account.type !== "standalone" && account.type !== "mnemonic") return;

    const needsPassphrase = account.requiresPassphrase && !this.#passphrases.has(account.address);
    const decision = request.skipApproval || needsPassphrase ? { mode: "manual" }
      : await this.getAutoApproveSettingsForTransactions(request.origin, sender, request.transactions, account.address);
    const automatic = decision.mode === "session";
    let viewMode;
    let signedTransactions;
    try {
      if (request.skipApproval) {
        const { state } = await this.getWalletState({});
        if (state === WalletState.LOCKED) {
          const { isApproved } = await ApprovalWindowManager.promptForUserApproval({ ...approval, path: WalletRoute.UNLOCK });
          if (!isApproved) throw new Error("Wallet is locked");
        }
      } else if (!automatic) {
        await PendingTransactions.register(requestId, {
          ...pending, ...(decision.mode === "offer" && { autoApproveSessionMinutes: decision.minutes }),
        });
        const confirmation = await ApprovalWindowManager.promptForUserApproval({
          ...approval, validate: this.signingPassphraseApproval(account),
        });
        if (!confirmation.isApproved) throw new Error(SIGNING_REJECTED);
        viewMode = confirmation.viewMode;
      }
      await this.assertSignerNotFlagged(request.origin, screening);
      signedTransactions = await this.signWithSoftwareSigner(
        account, signer => Promise.all(request.transactions.map(transaction => signer.signTransaction(transaction))),
        { passphrase: request.signingPassphrase }, automatic ? decision : undefined,
      );
    } catch (error) {
      if (decision.reservation) {
        await AutoApproveSessions.release(decision.reservation).catch(releaseError => {
          console.error("Could not release Auto Approve spending reservation", releaseError);
        });
      }
      throw error;
    }

    if (decision.mode === "offer") {
      try {
        if (await this.isAutoApproveSessionCurrent(decision, false)) {
          await AutoApproveSessions.assess({ ...decision, start: true });
        }
      } catch (error) {
        console.error("Could not start Auto Approve session", error);
      }
    }
    await recordSignatures(signedTransactions, viewMode);
    if (automatic && decision.shouldNotify) {
      this.sendNotification({ title: "Transaction Signed", description: "Transaction signed successfully on " + request.origin + "." });
    }
    return { signedTransactions };
  }
  static async signMessages(request, sender, skipConnectionCheck) {
    const { origin, signerAddress, messages } = request;
    await Promise.all([
      this.assertIsInitialised(),
      skipConnectionCheck ? Promise.resolve() : this.assertIsConnectedOrigin(origin),
    ]);
    await this.assertCanSignForAccount(origin, signerAddress);

    let siwsMismatch;
    for (const message of messages) {
      const bytes = Encoding.unmarshalBase64(message);
      MessageValidation.assertDoesNotContainTransactionPayload(bytes);
      const mismatch = MessageValidation.getSiwsMismatch(bytes, origin);
      if (mismatch) siwsMismatch = { ...siwsMismatch, ...mismatch };
    }

    const requestId = crypto.randomUUID();
    const account = await EncryptedAccountStore.mustGet(signerAddress);
    const screening = AddressScreening.screen([account.address]);
    const pending = { type: account.type, signerAddress, messages };
    const approval = { requestId, origin, path: WalletRoute.APPROVE_MESSAGE };
    const rejectionMessage = "User rejected the signing of the message";

    function recordMessages(signatures, viewMode) {
      signatures.forEach((_signature, index) => {
        WalletMetrics.recordMessageSigned({
          origin, walletType: account.type, signerAddress: account.address,
          message: messages[index], viewMode,
        });
      });
    }

    switch (account.type) {
      case "readonly":
        PendingMessages.register(requestId, { ...pending, siwsMismatch });
        await ApprovalWindowManager.promptForUserApproval(approval);
        throw new Error("Account is read-only and cannot sign messages");

      case "ledger":
      case "keystone":
      case "trezor": {
        PendingMessages.register(requestId, {
          ...pending, path: account.path,
          ...(account.type === "keystone" && { mfp: account.mfp }),
          siwsMismatch,
        });
        const { isApproved, signatures, viewMode } = await ApprovalWindowManager.promptForUserApproval({
          ...approval, forcePopup: request.forcePopup ?? false,
        });
        if (!isApproved || !signatures) throw new Error(rejectionMessage);
        await this.assertSignerNotFlagged(origin, screening);
        recordMessages(signatures, viewMode);
        return { signatures };
      }

      case "standalone":
      case "mnemonic": {
        await PendingMessages.register(requestId, { ...pending, siwsMismatch });
        const needsPassphrase = account.requiresPassphrase && !this.#passphrases.has(account.address);
        const session = request.skipApproval || needsPassphrase || siwsMismatch
          ? undefined : await this.getAutoApproveContext(origin, sender, signerAddress);
        const autoApprove = session?.active === true;

        let viewMode;
        if (request.skipApproval) {
          const { state } = await this.getWalletState({});
          if (state === WalletState.LOCKED) {
            const { isApproved } = await ApprovalWindowManager.promptForUserApproval({ ...approval, path: WalletRoute.UNLOCK });
            if (!isApproved) throw new Error("Wallet is locked");
          }
        } else if (!autoApprove) {
          const decision = await ApprovalWindowManager.promptForUserApproval({
            ...approval, validate: this.signingPassphraseApproval(account),
          });
          if (!decision.isApproved) throw new Error(rejectionMessage);
          viewMode = decision.viewMode;
        }

        await this.assertSignerNotFlagged(origin, screening);
        const signatures = await this.signWithSoftwareSigner(
          account,
          signer => Promise.all(messages.map(message => signer.signMessage(message))),
          { passphrase: request.signingPassphrase }, autoApprove ? session : undefined,
        );
        recordMessages(signatures, viewMode);
        if (autoApprove && session.shouldNotify) {
          this.sendNotification({
            title: "Message Signed",
            description: `Message signed successfully on ${origin}.`,
          });
        }
        return { signatures };
      }
    }
  }
  static async signOffchainMessage(request, sender) {
    if (request.messageVersion !== 1) throw new Error("Unsupported off-chain message version");
    await Promise.all([this.assertIsInitialised(), this.assertIsConnectedOrigin(request.origin)]);
    await this.assertCanSignForAccount(request.origin, request.signerAddress);
    const messageBytes = Encoding.unmarshalBase64(request.message);
    if (messageBytes.length === 0) throw new Error("Off-chain message must not be empty");
    if (messageBytes.length > MAX_OFFCHAIN_MESSAGE_BYTES) throw new Error("Off-chain message must not exceed 64 KiB");
    MessageValidation.assertDoesNotContainTransactionPayload(messageBytes);
    const siwsMismatch = MessageValidation.getSiwsMismatch(messageBytes, request.origin);
    let messageText;
    try {
      messageText = new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true,
      }).decode(messageBytes);
    } catch {
      throw new Error("Off-chain message must be valid UTF-8");
    }
    if (request.requiredSigners.length === 0) throw new Error("Required signers must not be empty");
    if (request.requiredSigners.length > 255) throw new Error("Required signers must not contain more than 255 signers");
    const requiredSignerKeys = request.requiredSigners.map(key => Encoding.unmarshalBase64(key));
    const signerKey = Encoding.unmarshalBase58(request.signerAddress);
    const signerFingerprint = bytesToHex(signerKey);
    const requiredSignerFingerprints = requiredSignerKeys.map(bytesToHex);
    if (requiredSignerKeys.some(key => key.length !== 32)) throw new Error("Required signers must be 32-byte public keys");
    if (new Set(requiredSignerFingerprints).size !== requiredSignerFingerprints.length) throw new Error("Required signers must not contain duplicates");
    if (!requiredSignerFingerprints.includes(signerFingerprint)) throw new Error("Required signers must include the signer's public key");
    const additionalRequiredSigners = request.requiredSigners.filter((_key, index) => requiredSignerFingerprints[index] !== signerFingerprint);
    const requestId = crypto.randomUUID();
    const account = await EncryptedAccountStore.mustGet(request.signerAddress);
    const screening = AddressScreening.screen([account.address]);
    switch (account.type) {
      case "ledger": {
        const requiredSignatories = requiredSignerKeys.map(key => ({ address: assertSolanaAddress(Encoding.marshalBase58(key)) }));
        const size = getOffchainMessageV1Encoder().getSizeFromValue({ version: 1, content: messageText, requiredSignatories });
        if (size > LEDGER_OFFCHAIN_ENVELOPE_LIMIT) {
          throw new Error(`Off-chain messages on Ledger must not exceed ${LEDGER_OFFCHAIN_ENVELOPE_LIMIT} bytes including required signers`);
        }
        await PendingMessages.register(requestId, {
          type: "ledger", signerAddress: request.signerAddress, messages: [request.message], path: account.path,
          additionalRequiredSigners, siwsMismatch,
        });
        const { isApproved, signatures, viewMode } = await ApprovalWindowManager.promptForUserApproval({
          requestId, origin: request.origin, path: WalletRoute.APPROVE_MESSAGE, forcePopup: request.forcePopup ?? false,
        });
        if (!isApproved || !signatures?.[0]) throw new Error("User rejected the signing of the message");
        await this.assertSignerNotFlagged(request.origin, screening);

        const signed = decodeLedgerSignature(Encoding.unmarshalBase64(signatures[0]));
        if (!ledgerMessageMatches(signed.signedMessage, messageBytes)) throw new Error(LEDGER_OFFCHAIN_UNSUPPORTED);
        if (!ledgerSignersMatch(signed.signedMessage, requiredSignerKeys) || !ed25519.verify(signed.signature, signed.signedMessage, signerKey)) {
          throw new Error("The connected Ledger device does not match the requested account");
        }
        const signature = Encoding.marshalBase64(signed.signature);
        const signedOffchainMessage = Encoding.marshalBase64(signed.signedMessage);
        WalletMetrics.recordMessageSigned({
          origin: request.origin, walletType: account.type, signerAddress: account.address,
          message: request.message, viewMode,
        });
        return { signature, signedOffchainMessage };
      }
      case "trezor":
        {
          const p = compileOffchainMessageV1Envelope({
              version: 1,
              content: messageText,
              requiredSignatories: requiredSignerKeys.map(E => ({
                address: assertSolanaAddress(Encoding.marshalBase58(E))
              }))
            }),
            y = new Uint8Array(p.content);
          await PendingMessages.register(requestId, {
            type: "trezor",
            signerAddress: request.signerAddress,
            messages: [request.message],
            path: account.path,
            additionalRequiredSigners: additionalRequiredSigners,
            siwsMismatch: siwsMismatch
          });
          const {
            isApproved: isApproved,
            signatures: signatures,
            viewMode: viewMode,
            ocmsUnsupported: ocmsUnsupported
          } = await ApprovalWindowManager.promptForUserApproval({
            requestId: requestId,
            origin: request.origin,
            path: WalletRoute.APPROVE_MESSAGE,
            forcePopup: request.forcePopup ?? !1
          });
          if (ocmsUnsupported && isExtensionUrl(request.origin)) throw new TrezorOcmsUnsupportedError();
          if (!isApproved || !signatures?.[0]) throw new Error("User rejected the signing of the message");
          return await this.assertSignerNotFlagged(request.origin, screening), this.assertValidOffchainSignature(Encoding.unmarshalBase64(signatures[0]), y, signerKey, "The connected Trezor does not match the requested off-chain message or account"), WalletMetrics.recordMessageSigned({
            origin: request.origin,
            walletType: account.type,
            signerAddress: account.address,
            message: request.message,
            viewMode: viewMode
          }), {
            signature: signatures[0],
            signedOffchainMessage: Encoding.marshalBase64(y)
          };
        }
      case "standalone":
      case "mnemonic": {
        const requiredSignatories = requiredSignerKeys.map(key => ({ address: assertSolanaAddress(Encoding.marshalBase58(key)) }));
        const envelope = compileOffchainMessageV1Envelope({ version: 1, content: messageText, requiredSignatories });
        const content = new Uint8Array(envelope.content);
        const signedOffchainMessage = Encoding.marshalBase64(content);

        await PendingMessages.register(requestId, {
          type: account.type, signerAddress: request.signerAddress, messages: [request.message],
          additionalRequiredSigners, siwsMismatch,
        });
        const needsPassphrase = account.requiresPassphrase && !this.#passphrases.has(account.address);
        const session = needsPassphrase || siwsMismatch || additionalRequiredSigners.length
          ? undefined : await this.getAutoApproveContext(request.origin, sender, account.address);
        const autoApprove = session?.active === true;

        const approval = { requestId, origin: request.origin };
        let viewMode;
        if (!autoApprove) {
          const decision = await ApprovalWindowManager.promptForUserApproval({
            ...approval, path: WalletRoute.APPROVE_MESSAGE, validate: this.signingPassphraseApproval(account),
          });
          if (!decision.isApproved) throw new Error("User rejected the signing of the message");
          viewMode = decision.viewMode;
        }

        await this.assertSignerNotFlagged(request.origin, screening);
        const signature = await this.signWithSoftwareSigner(
          account, signer => signer.signMessage(signedOffchainMessage), undefined, autoApprove ? session : undefined,
        );
        this.assertValidOffchainSignature(
          Encoding.unmarshalBase64(signature), content, signerKey, "The signing account produced an invalid off-chain message signature",
        );
        WalletMetrics.recordMessageSigned({
          origin: request.origin, walletType: account.type, signerAddress: account.address,
          message: request.message, viewMode,
        });
        if (autoApprove && session.shouldNotify) {
          this.sendNotification({
            title: "Message Signed",
            description: `Message signed successfully on ${request.origin}.`,
          });
        }
        return { signature, signedOffchainMessage };
      }
      case "keystone":
      case "readonly":
        throw new Error("Account does not support off-chain message signing");
    }
  }
  static async signIn(request, sender) {
    this.assertNoSignInLineBreaks(request);
    if (sender.frameId !== 0) await this.assertIsConnectedOrigin(request.origin);
    const host = new URL(request.origin).host;
    if (request.uri) {
      try {
        new URL(request.uri);
      } catch {
        throw new Error("Invalid sign-in URI");
      }
    }

    const [{ accounts }, { selectedAccountIdx }] = await Promise.all([this.listAccounts(), WalletSettings.get()]);
    const signIn = { ...request, domain: request.domain || host, address: request.address || accounts[selectedAccountIdx].address };
    const signedMessage = Encoding.marshalBase64(encodeSignInMessage(signIn));
    const { signatures } = await this.signMessages({
      origin: request.origin, signerAddress: signIn.address, messages: [signedMessage], forcePopup: request.forcePopup,
    }, sender, true);
    await ConnectedSites.append(parseHostname(request.origin) ?? "");
    return { signature: signatures[0], signedMessage };
  }

  static assertNoSignInLineBreaks(request) {
    const fields = [
      request.domain, request.address, request.statement, request.uri, request.version, request.chainId,
      request.nonce, request.issuedAt, request.expirationTime, request.notBefore, request.requestId, ...(request.resources ?? []),
    ];
    if (fields.some(value => value && /[\r\n]/.test(value))) throw new Error("Invalid sign-in request");
  }

  static async getAccounts(_request) {
    return this.#walletMutationMutex.runExclusive(async () => {
      const [{ accounts }, { selectedAccountIdx }] = await Promise.all([this.listAccounts(), WalletSettings.get()]);
      return { accounts, selectedAddress: accounts[selectedAccountIdx]?.address };
    });
  }

  static async listAccounts() {
    const accounts = await EncryptedAccountStore.list();
    return {
      accounts: accounts.map(({ type, label, address, mfp, requiresPassphrase }) => ({
        type, label, address,
        ...(type === "mnemonic" && { mfp, ...(requiresPassphrase && { requiresPassphrase: true }) }),
      })),
    };
  }

  static async getPendingTransaction({ id }) {
    const pending = await PendingTransactions.get(id);
    if (!pending) throw new Error(`Failed to find transaction ${id}`);
    return pending;
  }

  static async getPendingMessage({ id }) {
    const pending = await PendingMessages.get(id);
    if (!pending) throw new Error(`Failed to find message ${id}`);
    return pending;
  }

  static async updateUserSettings(request) {
    switch (request.type) {
      case "setJupiterTelemetry":
        if (typeof request.value !== "boolean") throw new Error("Invalid telemetry preference.");
        await WalletSettings.update({ jupiterTelemetry: request.value });
        return {};

      case "setSelectedAccount":
        return this.#walletMutationMutex.runExclusive(async () => {
          const [{ accounts }, connectedHosts] = await Promise.all([this.listAccounts(), ConnectedSites.list()]);
          const selectedIndex = accounts.findIndex(account => account.address === request.address);
          if (selectedIndex === -1) throw new Error("Failed to find account");

          const { previous } = await WalletSettings.update({ selectedAccountIdx: selectedIndex });
          ApprovalWindowManager.selectionChanged(request.address, request.approvalId);
          if (request.followSelected === true) void ApprovalWindowManager.notifyAccountListChanged(request.address);
          const previousAccount = accounts.at(previous.selectedAccountIdx);
          const selected = this.toWalletStandardAccount(accounts[selectedIndex], false);
          const jupiterAccounts = accounts.map(account => this.toWalletStandardAccount(account, true));
          const selectedForJupiter = jupiterAccounts[selectedIndex];
          const remaining = jupiterAccounts.filter(account => account.address !== selectedForJupiter.address);
          const revision = ++this.#accountSelectionRevision;

          // Screening runs after the selection is committed. Later selections supersede pending notifications.
          void AddressScreening.screen([selected.address]).then(async flagged => {
            if (revision !== this.#accountSelectionRevision) return;
            if (flagged) {
              await broadcastAccountChanged({ accounts: [] }, connectedHosts);
              return;
            }
            await Promise.all([
              broadcastAccountChanged({ accounts: [selectedForJupiter, ...remaining] }, connectedHosts.filter(host => host === "jup.ag")),
              broadcastAccountChanged({ accounts: [selectedForJupiter] }, connectedHosts.filter(host => host !== "jup.ag" && isJupiterHost(host))),
              broadcastAccountChanged({ accounts: [selected] }, connectedHosts.filter(host => !isJupiterHost(host))),
            ]);
          }).catch(error => console.error("Failed to broadcast the account change", error));

          if (previousAccount && previousAccount.address !== selected.address) {
            WalletMetrics.sendEvent(walletEvents.WALLET_SWITCHED, {
              previous: { address: previousAccount.address },
              current: { address: selected.address },
              view_mode: request.sourceViewMode,
            });
          }
          return {};
        });

      case "deleteAccount":
        return this.#walletMutationMutex.runExclusive(async () => {
          const [{ accounts }, { selectedAccountIdx }] = await Promise.all([this.listAccounts(), WalletSettings.get()]);
          if (accounts.length === 1) throw new Error("Cannot delete last account");
          const deletedIndex = accounts.findIndex(account => account.address === request.address);
          if (deletedIndex === -1) throw new Error("Failed to find account to delete");
          this.#passphrases.forget(request.address);
          await EncryptedAccountStore.delete(request.address);
          await Promise.all([
            AutoEarnSettings.remove(request.address),
            AccountBalanceCache.delete(request.address),
            AutoEarnAlarm.reset(),
          ]);
          if (deletedIndex < selectedAccountIdx) {
            await WalletSettings.update({ selectedAccountIdx: selectedAccountIdx - 1 });
          } else if (deletedIndex === selectedAccountIdx) {
            await WalletSettings.update({ selectedAccountIdx: 0 });
          }
          ApprovalWindowManager.notifyAccountListChanged();
          return {};
        });

      case "setAccountLabel":
        await EncryptedAccountStore.update(request.address, { label: request.label });
        ApprovalWindowManager.notifyAccountListChanged();
        return {};

      case "setAccountsOrder":
        return this.#walletMutationMutex.runExclusive(async () => {
          const { selectedAccountIdx } = await WalletSettings.get();
          const { accounts } = await this.listAccounts();
          const selectedAddress = accounts[selectedAccountIdx].address;
          await EncryptedAccountStore.reorder(request.addresses);
          const nextIndex = request.addresses.indexOf(selectedAddress);
          await WalletSettings.update({ selectedAccountIdx: Math.max(nextIndex, 0) });
          ApprovalWindowManager.notifyAccountListChanged();
          return {};
        });

      case "setUiMode": {
        const { previous, current } = await ApprovalWindowManager.setUiMode(request.mode, request.windowId);
        this.recordSettingChange(request, previous, current);
        return {};
      }

      case "setLockDelayMinutes": {
        const { previous, current } = await WalletSettings.update({ lockDelayMinutes: request.delay });
        await AutoLockAlarm.reset();
        this.recordSettingChange(request, previous.lockDelayMinutes, current.lockDelayMinutes);
        return {};
      }

      case "setShowBalances":
        return this.updateTrackedSetting(request, "showBalances", request.showBalances);
      case "setExplorer":
        return this.updateTrackedSetting(request, "explorer", request.explorer);
      case "setPhantomCompat":
        return this.updateTrackedSetting(request, "phantomCompat", request.value);
      case "setHoldingsValueFilter":
        return this.updateTrackedSetting(request, "holdingsValueFilter", request.value);
      case "setTickerWidget":
        return this.updateTrackedSetting(request, "tickerWidget", request.value);
      case "setTickerSiteEnabled":
        if (!Object.keys(TickerSitePatterns).includes(request.site)) throw new Error("invalid ticker site");
        await this.setTickerSiteEnabled(request.site, request.enabled, request.sourceViewMode);
        return {};
    }
  }

  static recordSettingChange({ type, sourceViewMode }, previous, current) {
    if (previous !== current) {
      WalletMetrics.sendEvent(walletEvents.SETTING_CHANGED, { key: type, previous, current, view_mode: sourceViewMode });
    }
  }

  static async updateTrackedSetting(request, field, value) {
    const { previous, current } = await WalletSettings.update({ [field]: value });
    this.recordSettingChange(request, previous[field], current[field]);
    return {};
  }

  static async setTickerSiteEnabled(site, enabled, sourceViewMode) {
    const { previous, current } = await WalletSettings.update(({ tickerDisabledSites }) => ({
      tickerDisabledSites: enabled ? tickerDisabledSites.filter(disabled => disabled !== site)
        : [...new Set([...tickerDisabledSites, site])],
    }));
    const wasEnabled = !previous.tickerDisabledSites.includes(site);
    const isEnabled = !current.tickerDisabledSites.includes(site);
    if (wasEnabled !== isEnabled) {
      WalletMetrics.sendEvent(walletEvents.SETTING_CHANGED, {
        key: "setTickerSiteEnabled", site, previous: wasEnabled, current: isEnabled, view_mode: sourceViewMode,
      });
    }
  }

  static async updateTickerSettings(request, site) {
    if (typeof request.siteEnabled === "boolean") {
      await this.setTickerSiteEnabled(site, request.siteEnabled);
      return {};
    }
    if (typeof request.verifiedOnly !== "boolean") throw new Error("invalid ticker settings");
    const mode = request.verifiedOnly ? "verified" : "enable";
    const { previous, current } = await WalletSettings.update(({ tickerWidget }) =>
      tickerWidget === "disable" ? {} : { tickerWidget: mode }
    );
    if (previous.tickerWidget === "disable") throw new Error("ticker widget is disabled");
    if (previous.tickerWidget !== current.tickerWidget) {
      WalletMetrics.sendEvent(walletEvents.SETTING_CHANGED, {
        key: "setTickerWidget", previous: previous.tickerWidget, current: current.tickerWidget,
      });
    }
    return {};
  }

  static async getUserSettings(_request) {
    const {
      id: _id,
      passwordSalt: _passwordSalt,
      selectedAccountIdx: _selectedAccountIndex,
      ...settings
    } = await WalletSettings.get();
    return { ...settings, ...await WalletEncryption.getPasskeySettings() };
  }
  static async getMetricsIdentity(_request) {
    const {
      id: id
    } = await WalletSettings.get();
    return {
      id: id
    };
  }
  static async getAutoApproveConfig(_request) {
    return AutoApproveSettings.get();
  }
  static async setAutoApproveConfig(request) {
    const {
        sourceViewMode: sourceViewMode,
        ...changes
      } = request,
      {
        previous: previous,
        current: current
      } = await AutoApproveSettings.update(changes);
    if (Object.keys(changes).some(key => previous[key] !== current[key])) await AutoApproveSessions.clear();
    return Object.keys(changes).some(a => previous[a] !== current[a]) && WalletMetrics.sendEvent(walletEvents.AUTO_APPROVE_CHANGED, {
      previous: {
        jupiter_auto_approve: previous.jupiterAutoApprove,
        meteora_auto_approve: previous.meteoraAutoApprove,
        orb_auto_approve: previous.orbAutoApprove,
        auto_approve_notifications: previous.autoApproveNotifications,
        per_tx_usd: previous.perTxUsd
      },
      current: {
        jupiter_auto_approve: current.jupiterAutoApprove,
        meteora_auto_approve: current.meteoraAutoApprove,
        orb_auto_approve: current.orbAutoApprove,
        auto_approve_notifications: current.autoApproveNotifications,
        per_tx_usd: current.perTxUsd
      },
      view_mode: sourceViewMode
    }), {};
  }
  static async getPopupCache(request) {
    return {
      value: await PopupCache.get(request.key)
    };
  }
  static async setPopupCache(request) {
    await PopupCache.set(request.key, request.value);
    return {};
  }
  static async getConnectedApps(_request) {
    return {
      domains: await ConnectedSites.list()
    };
  }
  static async removeConnectedApps(request) {
    if (request.domains === "__ALL__") await ConnectedSites.reset();
    else await ConnectedSites.delete(request.domains);
    await AutoApproveSessions.clear();
    return {};
  }
  static async trezorGetAddresses(request) {
    return TrezorWallet.getAddresses(request);
  }
  static async trezorSignTransaction(request) {
    return TrezorWallet.signTransaction(request);
  }
  static async trezorSignOffchainMessage(request) {
    return TrezorWallet.signOffchainMessage(request);
  }
  static resetLockAlarm(_request) {
    return AutoLockAlarm.reset();
  }
  static async updatePassword({ oldPassword, newPassword }) {
    return this.#walletMutationMutex.runExclusive(async () => {
      const { wasEnabled } = await WalletEncryption.rotatePassword(oldPassword, newPassword);
      this.#passphrases.clear();
      await AutoApproveSessions.clear();
      WalletMetrics.sendEvent(walletEvents.PASSWORD_CHANGED, {});
      if (wasEnabled) WalletMetrics.sendEvent(walletEvents.BIOMETRIC_CHANGED, { enabled: false, source: "password_change" });
      return {};
    });
  }

  static async factoryReset({ password, confirmation } = {}) {
    return this.#walletMutationMutex.runExclusive(async () => {
      const { state } = await this.getWalletState({});
      if (state === WalletState.UNLOCKED || password !== undefined || confirmation !== undefined) {
        if (confirmation !== WALLET_RESET_CONFIRMATION || typeof password !== "string") {
          throw new Error("Type the confirmation phrase and enter your password.");
        }
        await WalletEncryption.verifyPassword(password);
      } else if (state !== WalletState.LOCKED) {
        throw new Error("No wallet to reset");
      }
      this.#passphrases.clear();
      await this.lock({});
      await EncryptedAccountStore.reset();
      await Promise.all([
        WalletEncryption.resetHash(), WalletEncryption.clearWrappedKey(),
        ConnectedSites.reset(), WalletSettings.reset(),
        SavedContacts.reset(), RecentContacts.reset(), SearchHistory.reset(),
        AutoEarnSettings.reset(), AutoApproveSettings.reset(), AutoApproveSessions.clear({ resetSpending: true }),
        AccountBalanceCache.reset(), AutoEarnAlarm.reset(), ApprovalWindowManager.updateIcon(false),
      ]);
      void ApprovalWindowManager.notifyAccountListChanged();
      return {};
    });
  }
  static async listSavedContacts() {
    await this.assertIsInitialised();
    return { contacts: await SavedContacts.list() };
  }

  static async upsertSavedContact({ address, label }) {
    await this.assertIsInitialised();
    if (!isAddress(address)) throw new Error("Invalid contact address");
    const trimmed = label.trim();
    if (!trimmed) throw new Error("Label cannot be empty");
    if (validateLabel(trimmed, maxAddressLabelGraphemes)) throw new Error("Invalid contact label");
    await SavedContacts.upsert({ address, label: trimmed });
    return {};
  }

  static async deleteSavedContact({ address }) {
    await this.assertIsInitialised();
    if (!isAddress(address)) throw new Error("Invalid contact address");
    await SavedContacts.delete(address);
    return {};
  }

  static async reorderSavedContacts({ addresses }) {
    await this.assertIsInitialised();
    await SavedContacts.reorder(addresses);
    return {};
  }

  static async listRecentContacts() {
    await this.assertIsInitialised();
    const [recent, saved, wallets] = await Promise.all([RecentContacts.list(), SavedContacts.list(), EncryptedAccountStore.list()]);
    const labels = contacts => new Map(contacts.filter(contact => contact.label).map(contact => [contact.address, contact.label]));
    const savedLabels = labels(saved);
    const walletLabels = labels(wallets);
    return {
      contacts: recent
        .filter(contact => !resemblesAnotherContact(contact.address, { recent, saved, wallets }))
        .map(contact => {
          const label = savedLabels.get(contact.address) ?? walletLabels.get(contact.address);
          return label ? { ...contact, label } : contact;
        }),
    };
  }

  static async upsertRecentContact({ address }) {
    await this.assertIsInitialised();
    if (!isAddress(address)) throw new Error("Invalid contact address");
    await RecentContacts.upsert(address);
    return {};
  }

  static async deleteRecentContact({ address }) {
    await this.assertIsInitialised();
    if (!isAddress(address)) throw new Error("Invalid contact address");
    await RecentContacts.delete(address);
    return {};
  }

  static async getRecentRecipientsCursor({ wallet }) {
    await this.assertIsInitialised();
    if (!isAddress(wallet)) throw new Error("Invalid wallet address");
    return { cursor: await RecentContacts.getCursor(wallet) };
  }

  static async recordRecentRecipients(request) {
    await this.assertIsInitialised();
    const { wallet, recipients, cursor } = request;
    if (!isAddress(wallet)) throw new Error("Invalid wallet address");
    if (!recipients.every(({ address }) => isAddress(address))) throw new Error("Invalid contact address");
    if (recipients.some(({ timestamp }) => Number.isNaN(Date.parse(timestamp)))) throw new Error("Invalid contact timestamp");
    if (cursor !== undefined && !isRecipientsCursor(cursor)) throw new Error("Invalid recipients cursor");
    const [saved, wallets] = await Promise.all([SavedContacts.list(), EncryptedAccountStore.list()]);
    const account = wallets.find(({ address }) => address === wallet);
    if (!account || account.type === "readonly") throw new Error("Invalid wallet address");
    await RecentContacts.recordRecipients(wallet, recipients, [...saved, ...wallets].map(({ address }) => address), cursor);
    return {};
  }

  static async listGlobalSearchHistory() {
    await this.assertIsInitialised();
    const { history } = await SearchHistory.get();
    return { items: history };
  }

  static async upsertGlobalSearchHistory(request) {
    await this.assertIsInitialised();
    await SearchHistory.upsertHistory(request);
    return {};
  }

  static async resetGlobalSearchHistory() {
    await this.assertIsInitialised();
    await SearchHistory.update({ history: [] });
    return {};
  }

  static async getSearchVerifiedOnly(_request) {
    await this.assertIsInitialised();
    const { verifiedOnly } = await SearchHistory.get();
    return { value: verifiedOnly };
  }

  static async setSearchVerifiedOnly(request) {
    await this.assertIsInitialised();
    const { previous, current } = await SearchHistory.update({ verifiedOnly: request.value });
    if (previous.verifiedOnly !== current.verifiedOnly) {
      WalletMetrics.sendEvent(walletEvents.SETTING_CHANGED, {
        key: "setSearchVerifiedOnly", previous: previous.verifiedOnly, current: current.verifiedOnly,
        view_mode: request.sourceViewMode,
      });
    }
    return {};
  }

  static async getTriggerAuthToken({ address }) {
    await this.assertIsInitialised();
    return { token: await TriggerAuthTokenStore.get(address) };
  }

  static async setTriggerAuthToken({ address, token }) {
    await this.assertIsInitialised();
    await TriggerAuthTokenStore.set(address, token);
    return {};
  }

  static async clearTriggerAuthToken({ address }) {
    await this.assertIsInitialised();
    await TriggerAuthTokenStore.clear(address);
    return {};
  }

  static async isTriggerVaultRegistered({ address }) {
    await this.assertIsInitialised();
    return { registered: await TriggerVaultRegistrationStore.isRegistered(address) };
  }

  static async markTriggerVaultRegistered({ address }) {
    await this.assertIsInitialised();
    await TriggerVaultRegistrationStore.markRegistered(address);
    return {};
  }

  static async getAutoEarnSettings({ address }) {
    await this.assertIsInitialised();
    return AutoEarnSettings.get(address);
  }

  static async upsertAutoEarnSettings(request) {
    await this.assertIsInitialised();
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
    if (enabled) this.runAutoEarnDeposits();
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

  static async depositToken(signer, address, accountLabel, token, outputMint) {
    const order = await JupiterSwapApi.getOrder({
      inputMint: token.id,
      outputMint: outputMint,
      amount: token.rawAmount,
      taker: address,
      maxSupportedTransactionVersion: 1
    }, void 0, JupiterSwapApi.autoEarnHeader);
    if (order.error || !order.transaction) {
      console.error("Auto earn order failed", token.id, order.error);
      return;
    }
    const signedTransaction = await this.#signingPolicyMutex.runExclusive(async () => {
      const [{ state }, { biometricSigning }] = await Promise.all([
        this.getWalletState({}), WalletEncryption.getPasskeySettings(),
      ]);
      if (biometricSigning || state !== WalletState.UNLOCKED) throw new Error("Automatic signing is unavailable");
      return signer.signTransaction(order.transaction);
    });
    const execution = await JupiterSwapApi.postExecute({ requestId: order.requestId, signedTransaction }, JupiterSwapApi.autoEarnHeader);
    if (execution.code !== 0) {
      console.error("Auto earn execute failed", token.id, execution);
      return;
    }
    this.sendNotification({
      title: "Auto Earn Success",
      description: `Deposited ${token.symbol} into Jupiter Lend for ${accountLabel}.`
    }), await ApprovalWindowManager.notifyAutoEarnDeposit(address, [token.id, outputMint]);
  }
  static async runAutoEarnDeposits() {
    try {
      const { state } = await this.getWalletState({});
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
              await this.depositToken(signer, account.address, account.label, deposit, markets.get(deposit.id).receiptMint);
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

  static async getCachedAccountBalances() {
    return { balances: await AccountBalanceCache.list() };
  }

  static async refreshAccountBalances() {
    await this.assertIsUnlocked();
    const { accounts } = await this.listAccounts();
    const addresses = accounts.slice(0, AUTO_EARN_MAX_RETRIES).map(({ address }) => address);
    if (addresses.length === 0 || !(await AccountBalanceCache.claimDailyRefresh())) return {};

    async function refreshAddress(address) {
      try {
        const [holdings, positions] = await Promise.allSettled([
          WalletApi.getHoldings(address, { retry: 0 }),
          WalletApi.getPositions(address, { retry: 0 }),
        ]);
        const balance = {};
        if (holdings.status === "fulfilled") {
          balance.tokens = holdings.value.totalValue;
          balance.hasTokens = hasPortfolioBalance(holdings.value.tokens);
        } else {
          console.error("Failed to refresh cached account token balance", address, holdings.reason);
        }
        if (positions.status === "fulfilled" && positions.value.allFetchersSucceeded) {
          balance.defi = positions.value.totalValue;
        } else if (positions.status === "rejected") {
          console.error("Failed to refresh cached account defi balance", address, positions.reason);
        }
        if (balance.tokens !== undefined || balance.defi !== undefined) await AccountBalanceCache.upsert(address, balance);
      } catch (error) {
        console.error("Failed to refresh cached account balance", address, error);
      }
    }

    for (let offset = 0; offset < addresses.length; offset += AUTO_EARN_CONCURRENT_DEPOSITS) {
      const nextOffset = offset + AUTO_EARN_CONCURRENT_DEPOSITS;
      await Promise.all(addresses.slice(offset, nextOffset).map(refreshAddress));
      if (nextOffset < addresses.length) await new Promise(resolve => setTimeout(resolve, AUTO_EARN_RETRY_DELAY_MS));
    }
    return {};
  }

  static async setCachedAccountBalance(request) {
    await this.assertIsUnlocked();
    const { address, ...balance } = request;
    await AccountBalanceCache.upsert(address, balance);
    return {};
  }

  static async openTickerWidget(request, sender) {
    const { mintAddress, source } = request;
    if (!isAddress(mintAddress)) return {};
    const search = new URLSearchParams({ sell: tickerSwapSellMint(mintAddress), buy: mintAddress, source });
    const { ok, surface } = await ApprovalWindowManager.createContextWindow(`${WalletRoute.SWAP}?${search}`, sender);
    try {
      const { state } = await this.getWalletState({});
      WalletMetrics.sendEvent(walletEvents.TICKER_WIDGET_WINDOW_RESULT, { ok, surface, mint: mintAddress, wallet_state: state });
    } catch (error) {
      console.error("Failed to record ticker widget window result", error);
    }
    return {};
  }

}

export { WalletService };
