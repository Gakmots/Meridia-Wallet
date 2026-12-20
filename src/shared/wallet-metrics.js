export function walletMetricsConfig(browser) {
  return {
    app: {
      name: "jupiter-wallet",
      version: browser.runtime.getManifest().version,
      environment: "production",
    },
    apiUrl: "https://wallet-api.jup.ag",
  };
}

export function walletMetricsAccount(id) {
  return { id, type: "account" };
}

export const walletEvents = {
  WALLET_ADDED: "wallet.extension.wallet_added",
  TRANSACTION_SIGNED: "wallet.extension.transaction_signed",
  MESSAGE_SIGNED: "wallet.extension.message_signed",
  POPUP_OPENED: "wallet.extension.popup_opened",
  PAGE_VIEW: "wallet.extension.page_view",
  ERROR: "wallet.extension.error",
  SETTING_CHANGED: "wallet.extension.setting_changed",
  AUTO_APPROVE_CHANGED: "wallet.extension.auto_approve_changed",
  AUTO_APPROVE_SCANNED: "wallet.extension.auto_approve_scanned",
  AUTO_EARN_CHANGED: "wallet.extension.auto_earn_changed",
  BIOMETRIC_CHANGED: "wallet.extension.biometric_changed",
  PASSWORD_CHANGED: "wallet.extension.password_changed",
  HOME_ACTION_CLICKED: "wallet.extension.home_action_clicked",
  TOKEN_ROW_CLICKED: "wallet.extension.token_row_clicked",
  TOKEN_CHART_TIMEFRAME_SELECTED: "wallet.extension.token_chart_timeframe_selected",
  NET_WORTH_CHART_RANGE_SELECTED: "wallet.extension.net_worth_chart_range_selected",
  PNL_CALENDAR_MONTH_CHANGED: "wallet.extension.pnl_calendar_month_changed",
  RECLAIM_INITIATED: "wallet.extension.reclaim_initiated",
  RECLAIM_COMPLETED: "wallet.extension.reclaim_completed",
  SEND_SUBMITTED: "wallet.extension.send_submitted",
  NFT_SEND_SUBMITTED: "wallet.extension.nft_send_submitted",
  RECEIVE_ADDRESS_COPIED: "wallet.extension.receive_address_copied",
  TICKER_WIDGET_HOVERED: "wallet.extension.ticker_widget_hovered",
  TICKER_WIDGET_CLICKED: "wallet.extension.ticker_widget_clicked",
  TICKER_WIDGET_SWAP_INITIATED: "wallet.extension.ticker_widget_swap_initiated",
  TICKER_WIDGET_OPENED: "wallet.extension.ticker_widget_opened",
  TICKER_WIDGET_CTA_CLICKED: "wallet.extension.ticker_widget_cta_clicked",
  TICKER_WIDGET_POPOVER_RESULT: "wallet.extension.ticker_widget_popover_result",
  TICKER_WIDGET_POPOVER_INTERACTION: "wallet.extension.ticker_widget_popover_interaction",
  TICKER_WIDGET_WINDOW_RESULT: "wallet.extension.ticker_widget_window_result",
  DEFI_POSITION_EXPANDED: "wallet.extension.defi_position_expanded",
  WALLET_SWITCHED: "wallet.extension.wallet_switched",
  SEARCH_QUERY_SUBMITTED: "wallet.extension.search_query_submitted",
  PAGE_TAB_VISITED: "wallet.extension.page_tab_visited",
  BLOCK_EXPLORER_OPENED: "wallet.extension.block_explorer_opened",
  ORDER_SUBMITTED: "wallet.extension.order_submitted",
  SWAP_SUBMITTED: "wallet.extension.swap_submitted",
  SWAP_ASSET_CHANGED: "wallet.extension.swap_asset_changed",
  ORDER_TYPE_SELECTED: "wallet.extension.order_type_selected",
  ORDER_TAB_VIEWED: "wallet.extension.order_tab_viewed",
  RATE_PROMPT_SHOWN: "wallet.extension.rate_prompt_shown",
  RATE_PROMPT_REVIEW_CLICKED: "wallet.extension.rate_prompt_review_clicked",
  RATE_PROMPT_MAYBE_LATER_CLICKED: "wallet.extension.rate_prompt_maybe_later_clicked",
  RATE_PROMPT_DISMISSED: "wallet.extension.rate_prompt_dismissed",
  RATE_PROMPT_FEEDBACK_CLICKED: "wallet.extension.rate_prompt_feedback_clicked"
};
