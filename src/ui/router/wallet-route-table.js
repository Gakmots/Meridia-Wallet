import { createComponent } from "../runtime/solid-reactivity.js";
import { WalletRoute } from "../wallet-routes.js";

export function walletRouteTable(screens) {
  return [
    [() => WalletRoute.ROOT, screens.IndexScreen],
    [() => WalletRoute.ONBOARD, screens.Onboarding],
    [() => WalletRoute.HOME, screens.WalletHome],
    [() => WalletRoute.SEARCH, screens.SearchScreen],
    [() => WalletRoute.UNLOCK, screens.UnlockRouter],
    [() => WalletRoute.APPROVE_CONNECT, screens.ApproveConnectionScreen],
    [() => WalletRoute.APPROVE_CONNECT_ACCOUNTS, screens.WalletAccountsScreen],
    [() => WalletRoute.APPROVE_TRANSACTION, screens.ApproveTransactionScreen],
    [() => WalletRoute.APPROVE_MESSAGE, screens.ApproveMessageScreen],
    [() => WalletRoute.APPROVE_BLOCKED(), route => createComponent(screens.BlockedAddressScreen, {
      get address() { return route.params.address; },
    })],
    [() => WalletRoute.RECEIVE, screens.ReceiveScreen],
    [() => WalletRoute.SEND, screens.SendScreen],
    [() => WalletRoute.SEND_NFT, screens.SendCollectibleScreen],
    [() => WalletRoute.NFT_DETAIL(), screens.CollectibleDetailsScreen],
    [() => WalletRoute.SWAP, screens.SwapScreen],
    [() => WalletRoute.ORDERS, screens.OrdersScreen],
    [() => WalletRoute.ORDER_DETAIL(), screens.OrderDetailsScreen],
    [() => WalletRoute.ACCOUNTS, screens.WalletAccountsScreen],
    [() => WalletRoute.ACCOUNTS_RENAME(), screens.RenameAccountScreen],
    [() => WalletRoute.ACCOUNTS_KEY(), screens.AccountKeyScreen],
    [() => WalletRoute.ASSETS(), screens.AccountAssetsScreen],
    [() => WalletRoute.SETTINGS, screens.SettingsScreen],
    [() => WalletRoute.SETTINGS_AUTO_APPROVE, screens.AutoApproveSettingsScreen],
    [() => WalletRoute.SETTINGS_AUTO_APPROVE_LIMITS, () => createComponent(screens.EditSpendingLimit, {
      variant: "page",
    })],
    [() => WalletRoute.SETTINGS_CONNECTED_APPS, screens.ConnectedAppsSettingsScreen],
    [() => WalletRoute.SETTINGS_AUTO_LOCK, screens.AutoLockSettingsScreen],
    [() => WalletRoute.SETTINGS_CHANGE_PASSWORD, screens.ChangePasswordScreen],
    [() => WalletRoute.SETTINGS_PASSKEY, screens.PasskeySettingsScreen],
    [() => WalletRoute.SETTINGS_BLOCK_EXPLORER, screens.BlockExplorerSettingsScreen],
    [() => WalletRoute.SETTINGS_PHANTOM_COMPAT, screens.PhantomCompatibilitySettingsScreen],
    [() => WalletRoute.SETTINGS_JUPITER_ANALYTICS, screens.JupiterAnalyticsSettings],
    [() => WalletRoute.SETTINGS_AUTO_EARN, screens.AutoEarnSettingsScreen],
    [() => WalletRoute.SETTINGS_TICKER_WIDGET, screens.TickerWidgetSettingsScreen],
    [() => WalletRoute.SETTINGS_CHANGELOG, screens.ChangelogScreen],
    [() => WalletRoute.PNL, screens.PortfolioPnLScreen],
    [() => WalletRoute.ADDRESS_BOOK, screens.AddressBookScreen],
    [() => WalletRoute.ADDRESS_BOOK_SAVE, screens.SaveAddressBookEntryScreen],
    [() => WalletRoute.TOKEN_RECLAIM, screens.TokenReclaimScreen],
  ];
}
