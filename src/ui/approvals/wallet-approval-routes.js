import { ShortAddress } from "../components/short-address.js";
import { Encoding } from "../extension-messenger.js";
import { TrezorOcmsUnsupportedError } from "../../shared/trezor-error.js";
import { transactionTools, transactionValidator, WalletApi } from "../runtime/wallet-data.js";
import { KeystoneWallet, LedgerWallet } from "../runtime/wallet-devices.js";
import { BrandMark, isExtensionUrl, useMetrics, useModal, useScreening, useWallet, WalletClient } from "../runtime/wallet-environment.js";
import { isAutoApproveHost } from "../runtime/wallet-view-client.js";
import { mergeClasses } from "../vendor/classes.js";
import { useSearchParams } from "../vendor/router.js";
import { createApprovalContext, useApprovalRequestId } from "./approval-context.js";
import { ApprovalButtons, RiskWarning } from "./approval-controls.js";
import { createConnectionApproval } from "./connection-approval.js";
import { createMessageReview } from "./message-review.js";
import { createSignatureScreens } from "./signature-screens.js";

const { BlockedAddressScreen, ApprovalAccountBoundary, useSiteScan } = createApprovalContext({ WalletApi, WalletClient, useScreening });

const { SiteIcon, ApprovalHeader, ApproveConnectionScreen } = createConnectionApproval({
  ApprovalAccountBoundary, ApprovalButtons, BrandMark, RiskWarning, WalletClient,
  cx: mergeClasses, isExtensionUrl, useSearchParams, useSiteScan, useWallet,
});

function hasExtraSigners(t) {
  return "additionalRequiredSigners" in t && t.additionalRequiredSigners !== void 0;
}

const MessageReview = createMessageReview({
  AddressLabel: ShortAddress, ApprovalButtons, WalletClient, hasExtraSigners,
  formatSigner: signer => Encoding.marshalBase58(Encoding.unmarshalBase64(signer)),
  useModal,
});

const { ApproveMessageScreen, ApproveTransactionScreen } = createSignatureScreens({
  WalletApi, WalletClient, Keystone: KeystoneWallet, Ledger: LedgerWallet,
  Header: ApprovalHeader, AccountBoundary: ApprovalAccountBoundary, MessageReview, useRequestId: useApprovalRequestId,
  isAutoApproveHost, isExtensionUrl, hasExtraSigners, isOffchainMessageUnsupported: error => TrezorOcmsUnsupportedError.is(error),
  transactionValidator, transactionTools, useMetrics, useModal, useSiteScan,
});

export { ApproveConnectionScreen, ApproveMessageScreen, ApproveTransactionScreen, BlockedAddressScreen, SiteIcon };
