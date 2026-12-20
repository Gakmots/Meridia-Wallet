import { BalanceAmount } from "../components/amount-display.js";
import { QrCode } from "../components/qr-code.js";
import { ShortAddress } from "../components/short-address.js";
import { TokenImage } from "../components/token-image.js";
import { Tooltip } from "../components/tooltip.js";
import { PageHeader } from "../router/wallet-header.js";
import { useClipboardFeedback } from "../runtime/clipboard-feedback.js";
import { WalletApi } from "../runtime/wallet-data.js";
import { useBack, useMetrics, useWallet, walletEventTypes } from "../runtime/wallet-environment.js";
import { Menu } from "../vendor/overlay-primitives.js";
import { useSearchParams } from "../vendor/router.js";
import { ChainIcon } from "./chain-icon.js";
import { createDepositDetails } from "./deposit-details.js";
import { createDepositQueries } from "./deposit-queries.js";
import { createReceiveScreen } from "./receive-screen.js";

const { useDepositAddresses, useDepositIcons, useDepositTokens } = createDepositQueries({ WalletApi, useWallet });

const ReceiveScreen = createReceiveScreen({
  PageHeader, ChainIcon, Menu,
  DepositDetails: createDepositDetails({
    ChainIcon, Menu, TokenIcon: TokenImage, Tooltip, ShortAddress, QrCode, FormattedNumber: BalanceAmount,
  }),
  receiveAddressCopied: walletEventTypes.RECEIVE_ADDRESS_COPIED,
  useBack, useClipboardFeedback,
  useDepositAddresses, useDepositIcons, useDepositTokens,
  useMetrics, useSearchParams, useWallet,
});

export { ReceiveScreen };
