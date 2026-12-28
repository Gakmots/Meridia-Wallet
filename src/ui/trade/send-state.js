import { t } from "../i18n/index.js";
import { decimalFromQuery } from "../components/decimal-input.js";
import { transactionAction } from "./transaction-action.js";
import { walletEvents } from "../../shared/wallet-metrics.js";
import { isAddress } from "../../shared/solana-kit.js";
import { scaledTokenMultiplier } from "../portfolio/asset-data-api.js";
import { useInvalidatePortfolio } from "../portfolio/invalidate-portfolio.js";
import { wellKnownTokens } from "../portfolio/token-constants.js";
import { createComponent, createContext, createMemo, createSignal, useContext } from "../runtime/solid-reactivity.js";
import { useQuery } from "../vendor/query.js";
import { useSearchParams } from "../vendor/router.js";
import { executeSignedTransaction, UncertainTransactionError } from "./execute-signed-transaction.js";
import { isTransactionSigningCancelled } from "./trade-errors.js";

const transferErrors = {
  [-7000]: t("This transaction expired before it was sent. Please try again."),
  [-7005]: t("This transaction expired before it was sent. Please try again."),
};
const generalSendError = t("Send failed. Please try again.");
const nativeToken = wellKnownTokens.SOL;

function useRecipient(search, writeSearch, accounts, contacts, useDomainResolution) {
  const recipient = createMemo(() => search.recipient?.trim() ?? "");
  function setRecipient(value) {
    writeSearch({ recipient: value }, { replace: true });
  }
  const { query: domainQuery } = useDomainResolution(recipient);
  const recipientAddress = createMemo(() => domainQuery.data ?? recipient());
  const recipientLabel = createMemo(() => {
    const savedContact = contacts.data?.saved.find(contact => contact.address === recipientAddress());
    if (savedContact) return savedContact.label;
    const walletAccount = accounts().find(account => account.address === recipientAddress());
    return walletAccount ? walletAccount.label : null;
  });
  return { recipient, setRecipient, recipientAddress, recipientLabel, domainQuery };
}

function sendContext(initialize, errorMessage) {
  const context = createContext();
  function Provider(props) {
    return createComponent(context.Provider, { value: initialize(), get children() { return props.children; } });
  }
  function useState() {
    const state = useContext(context);
    if (!state) throw new Error(errorMessage);
    return state;
  }
  return [Provider, useState];
}

export const sendViews = { FORM: "form", ASSET: "asset" };

export function createSendProviders({
  WalletApi, WalletClient, AssetDataApi, useWallet, useTokenPortfolio, useAmounts, useMetrics, useContacts, useBlockExplorer, useToast,
  useDomainResolution, useCollectibleAsset, prefetchScreening, signWalletTransaction,
}) {
  function useSendErrors() {
    const [executeError, setExecuteError] = createSignal(null);
    const toast = useToast();
    const { openExplorer } = useBlockExplorer();
    function reportFailure(message, signature) {
      setExecuteError(message);
      const action = transactionAction(signature, openExplorer);
      if (action) toast.show({ tone: "error", message: t("Could not confirm transfer."), action });
    }
    return { executeError, setExecuteError, reportFailure };
  }

  function collectibleSendState() {
    const [search, writeSearch] = useSearchParams();
    const { accounts, selectedAccount } = useWallet();
    const contacts = useContacts();
    const refreshPortfolio = useInvalidatePortfolio();
    const { sendEvent, recordError } = useMetrics();
    const [isExecuting, setExecuting] = createSignal(false);
    const { executeError, setExecuteError, reportFailure } = useSendErrors();
    const [sendResult, setSendResult] = createSignal(null);
    const destination = useRecipient(search, writeSearch, accounts, contacts, useDomainResolution);
    const { recipient, recipientAddress, recipientLabel, domainQuery } = destination;
    const mint = createMemo(() => search.mint?.trim() ?? "");
    const name = createMemo(() => search.name ?? "");
    const image = createMemo(() => search.image ?? "");
    const { query: asset } = useCollectibleAsset(mint);
    const isNonTransferable = createMemo(() => asset.data?.isNonTransferable ?? false);

    async function submit() {
      const account = selectedAccount();
      if (!account || !isAddress(recipientAddress()) || !isAddress(mint()) || !asset.data || asset.data.isNonTransferable) return;
      const sender = account.address;
      prefetchScreening([sender]);
      setExecuting(true);
      setExecuteError(null);
      sendEvent(walletEvents.NFT_SEND_SUBMITTED, { mint: mint(), address_type: domainQuery.data ? "domain" : "raw" });

      let signed = false;
      try {
        const preview = await WalletApi.getTransferTx({ sender, recipient: recipientAddress(), mint: mint(), amount: "1" });
        if ("error" in preview || !preview.transaction) {
          const detail = "error" in preview ? preview.error : t("Failed to simulate transfer.");
          setExecuteError(detail.includes("debit an account but found no record of a prior credit")
            ? t("Not enough SOL to complete this transfer.") : detail);
          return;
        }
        const { transaction, requestId } = preview;
        const signedTransaction = await signWalletTransaction(account, transaction);
        signed = true;
        const { code, signature } = await executeSignedTransaction(
          body => WalletApi.postExecuteTransfer(body), { requestId, signedTransaction }, { uncertainCodes: [-7006] },
        );
        if (code !== 0) {
          recordError(new Error(`Transfer execute failed with code ${code}`), { error: { type: "nft-send:execute", code: String(code) } });
          reportFailure(transferErrors[code] ?? generalSendError, signature);
          return;
        }

        try {
          await WalletClient.upsertRecentContact({ address: recipientAddress() });
        } catch (error) {
          console.error("Failed to record recent contact", recipientAddress(), error);
        }
        contacts.refetch();
        setSendResult({
          name: name(), recipientAddress: recipientAddress(),
          recipientLabel: recipientLabel() ?? (domainQuery.data ? recipient() : null), signature,
        });
      } catch (error) {
        console.error("Failed to send NFT", error);
        if (isTransactionSigningCancelled(error)) return;
        recordError(error, { error: { type: "nft-send" } });
        if (error instanceof UncertainTransactionError) reportFailure(error.message, error.signature);
        else setExecuteError(generalSendError);
      } finally {
        setExecuting(false);
        if (signed) refreshPortfolio(sender, { affectsPositions: true, mints: [nativeToken.id] });
      }
    }

    return { ...destination, mint, name, image, asset, isNonTransferable, isExecuting, executeError, sendResult, submit };
  }

  function tokenSendState() {
    const [view, setView] = createSignal(sendViews.FORM);
    const [sendResult, setSendResult] = createSignal(null);
    const [search, writeSearch] = useSearchParams();
    const portfolio = useTokenPortfolio();
    const refreshPortfolio = useInvalidatePortfolio();
    const { toChainAmount, bigIntAbs, removeInsignificantZeros } = useAmounts();
    const { sendEvent, recordError } = useMetrics();
    const { accounts, selectedAccount } = useWallet();
    const contacts = useContacts();
    const [isExecuting, setExecuting] = createSignal(false);
    const { executeError, setExecuteError, reportFailure } = useSendErrors();
    const destination = useRecipient(search, writeSearch, accounts, contacts, useDomainResolution);
    const { recipient, recipientAddress, recipientLabel, domainQuery } = destination;
    const mint = createMemo(() => search.mint?.trim() ?? nativeToken.id);
    function setMint(value) {
      writeSearch({ mint: value }, { replace: true });
    }
    const heldAsset = createMemo(() => portfolio.data?.tokens.find(token => token.id === mint()));
    const unheldAsset = useQuery(() => ({
      queryKey: ["send-unheld-asset", mint()],
      queryFn: async ({ queryKey: [, id] }) => {
        const asset = (await AssetDataApi.search({ query: id })).find(token => token.id === id);
        if (!asset) return null;
        return {
          id: asset.id, symbol: asset.symbol, icon: asset.icon, decimals: asset.decimals,
          price: asset.usdPrice ?? 0, priceChange: asset.stats24h?.priceChange ?? 0, isVerified: asset.isVerified,
          tags: asset.tags?.includes("jup-lend-earn") ? ["jup-lend-earn"] : undefined,
          scaledUiMultiplier: scaledTokenMultiplier(asset.scaledUiConfig),
        };
      },
      enabled: !!mint() && !!portfolio.data && !heldAsset(),
    }));
    const selectedAsset = createMemo(previous => {
      if (!mint()) return nativeToken;
      const held = heldAsset();
      if (held) return held;
      const fallback = previous.id === mint() ? previous : { id: mint(), symbol: "", decimals: 0, price: 0, priceChange: 0 };
      return { ...(unheldAsset.data ?? fallback), amount: 0, rawAmount: "0", value: 0, aggregateBalance: undefined };
    }, nativeToken);
    const amount = createMemo(() => decimalFromQuery(search.amount));
    const rawAmount = createMemo(() => {
      if (!amount()) return "";
      const asset = selectedAsset();
      const raw = toChainAmount(amount(), asset.decimals, asset.scaledUiMultiplier);
      return asset.scaledUiMultiplier && bigIntAbs(BigInt(raw) - BigInt(asset.rawAmount)) <= 1n ? asset.rawAmount : raw;
    });
    function setAmount(value) {
      writeSearch({ amount: value }, { replace: true });
    }

    async function submit() {
      const account = selectedAccount();
      if (!account || !recipientAddress() || !isAddress(recipientAddress())) return;
      if (!/^\d+$/.test(rawAmount()) || BigInt(rawAmount()) <= 0n) return;
      const sender = account.address;
      prefetchScreening([sender]);
      setExecuting(true);
      setExecuteError(null);
      sendEvent(walletEvents.SEND_SUBMITTED, {
        token: selectedAsset().symbol || selectedAsset().id, amount_usd: selectedAsset().price * Number(amount()),
        address_type: domainQuery.data ? "domain" : "raw",
      });

      const mintId = selectedAsset().id;
      let signed = false;
      let failedExecution = false;
      try {
        const preview = await WalletApi.getTransferTx({ sender, recipient: recipientAddress(), mint: mintId, amount: rawAmount() });
        if ("error" in preview || !preview.transaction) {
          setExecuteError("error" in preview ? preview.error : t("Failed to simulate transfer."));
          return;
        }
        const { transaction, requestId } = preview;
        const signedTransaction = await signWalletTransaction(account, transaction);
        signed = true;
        const { code, signature } = await executeSignedTransaction(
          body => WalletApi.postExecuteTransfer(body), { requestId, signedTransaction }, { uncertainCodes: [-7006] },
        );
        if (code !== 0) {
          failedExecution = true;
          recordError(new Error(`Transfer execute failed with code ${code}`), { error: { type: "send:execute", code: String(code) } });
          reportFailure(transferErrors[code] ?? generalSendError, signature);
          return;
        }

        try {
          await WalletClient.upsertRecentContact({ address: recipientAddress() });
        } catch (error) {
          console.error("Failed to record recent contact", recipientAddress(), error);
        }
        contacts.refetch();
        setSendResult({
          tokenId: selectedAsset().id, tokenSymbol: selectedAsset().symbol, tokenIcon: selectedAsset().icon,
          amount: Number(amount()), displayAmount: removeInsignificantZeros(amount()), recipientAddress: recipientAddress(),
          recipientLabel: recipientLabel() ?? (domainQuery.data ? recipient() : null),
          signature, timestamp: new Date().toISOString(),
        });
        setAmount("");
      } catch (error) {
        console.error(error);
        if (isTransactionSigningCancelled(error)) return;
        recordError(error, { error: { type: "send" } });
        if (error instanceof UncertainTransactionError) reportFailure(error.message, error.signature);
        else setExecuteError(generalSendError);
      } finally {
        setExecuting(false);
        if (signed) refreshPortfolio(sender, { mints: [failedExecution ? nativeToken.id : mintId] });
      }
    }

    return { view, setView, sendResult, ...destination, setMint, amount, rawAmount, setAmount, selectedAsset, isExecuting, executeError, submit };
  }

  const [SendNftProvider, useNftSend] = sendContext(collectibleSendState, "useSendNft must be used within a SendNftProvider");
  const [SendProvider, useSend] = sendContext(tokenSendState, "useSend must be used within a SendProvider");
  return { SendProvider, useSend, SendNftProvider, useNftSend };
}
