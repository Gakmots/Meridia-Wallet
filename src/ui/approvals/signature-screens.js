import { t } from "../i18n/index.js";
import { isDurableNonceTransaction } from "../../shared/durable-nonce.js";
import { BalanceAmount, ChangeAmount } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { ShortAddress } from "../components/short-address.js";
import { TokenImage } from "../components/token-image.js";
import {
  LedgerBlindSigningRequiredError, LedgerCanonicalOffchainMessageUnsupportedError, LedgerDeviceNotConnectedError,
} from "../hardware/ledger-wallet.js";
import { LedgerAction } from "../hardware/wallet-devices.js";
import { Encoding } from "../runtime/codecs.js";
import { createComponent, createSignal } from "../runtime/solid-reactivity.js";
import { useQuery } from "../vendor/query.js";
import { useSearchParams } from "../vendor/router.js";
import { ApprovalButtons, RiskAdvisory, RiskWarning } from "./approval-controls.js";
import { createApprovalScreen } from "./approval-screen.js";
import { createHardwareApprovals } from "./hardware-approvals.js";
import { createTransactionReview } from "./transaction-review.js";
import { summarizeSimulation, summarizeTransactionChanges } from "./transaction-summary.js";

export function createSignatureScreens({
  WalletApi, WalletClient, Keystone, Ledger, Header, AccountBoundary, MessageReview, useRequestId,
  isAutoApproveHost, isExtensionUrl, hasExtraSigners, isOffchainMessageUnsupported,
  transactionValidator, transactionTools, useMetrics, useModal, useSiteScan, useSettings,
}) {
  const hardware = createHardwareApprovals({
    ApprovalButtons, Keystone, Ledger, LedgerAction, WalletApi, WalletClient, hasExtraSigners,
    isExtensionUrl, isOffchainMessageUnsupported, useMetrics, useSearchParams,
    decodeBase64: Encoding.unmarshalBase64,
    encodeBase64: value => Encoding.marshalBase64(value),
    isLedgerDisconnected: error => error instanceof LedgerDeviceNotConnectedError,
    isLedgerMessageUnsupported: error => error instanceof LedgerCanonicalOffchainMessageUnsupportedError,
    isLedgerBlindSigningRequired: error => error instanceof LedgerBlindSigningRequiredError,
    replaceBlockhash: (transaction, blockhash) => transactionTools.replaceBlockhash(transaction, blockhash),
  });

  const ApproveMessageScreen = createApprovalScreen({
    title: t("Sign Message"), useRequestId, AccountBoundary, Header,
    loadPendingRequest: request => WalletClient.getPendingMessage(request),
    initialView: "message",
    views: [
      ["message", MessageReview],
      ["ledger", hardware.LedgerMessageApproval],
      ["keystone", hardware.KeystoneMessageApproval],
      ["trezor", hardware.TrezorMessageApproval],
    ],
    renderView: (Component, request, setView) => createComponent(Component, {
      setView,
      get pendingMsg() { return request(); },
    }),
  });

  const TransactionReview = createTransactionReview({
    AddressLabel: ShortAddress, ApprovalButtons, TokenIcon: TokenImage,
    CompactAmount: CompactNumber, FixedAmount: BalanceAmount, FlexibleAmount: ChangeAmount,
    RiskWarning, RiskAdvisory, WalletApi, WalletClient, isAutoApproveHost, isExtensionUrl,
    isDurableNonce: transaction => isDurableNonceTransaction(transactionValidator, transaction),
    summarizeSimulation, summarizeTransactionChanges, useModal, useQuery, useSearchParams, useSiteScan,
  });

  const ApproveTransactionScreen = createApprovalScreen({
    title: t("Confirm Transaction"), className: "relative flex flex-1 flex-col space-y-4 p-4",
    useRequestId, AccountBoundary, Header,
    loadPendingRequest: request => WalletClient.getPendingTransaction(request),
    initialView: "simulation",
    createRequestState(request) {
      if (request.type !== "ledger") return;
      const { settings } = useSettings();
      const [override, setOverride] = createSignal();
      return { enabled: () => override() ?? (settings.ledgerClearSignEnabled !== false), change: setOverride };
    },
    views: [
      ["simulation", TransactionReview],
      ["ledger", hardware.LedgerTransactionApproval],
      ["keystone", hardware.KeystoneTransactionApproval],
      ["trezor", hardware.TrezorTransactionApproval],
    ],
    renderView: (Component, request, setView, ledgerSigning) => createComponent(Component, {
      setView, ledgerSigning,
      get pendingTx() { return request(); },
    }),
  });

  return { ApproveMessageScreen, ApproveTransactionScreen };
}
