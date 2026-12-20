import { CompactNumber } from "../components/compact-number.js";
import { createComponent, createMemo, createSignal, delegateEvents, insert, Match, onMount, Show, Switch, template } from "../extension-messenger.js";
import { jupiterLinks } from "../runtime/jupiter-links.js";
import { walletStorage } from "../runtime/wallet-environment.js";
import { createTokenAccountWarning } from "./token-account.js";

const reviewNotice = template('<div class="flex items-center gap-2 rounded-xl bg-yellow-900/15 px-4 py-3 text-sm ring-1 ring-yellow-800"><div class="i-tabler:info-circle size-4 flex-none text-yellow-400"></div><span class="flex-1 text-yellow-400">Transactions now execute immediately. No more review page.</span><button type=button class="i-tabler:x transition-100 size-4 flex-none cursor-pointer text-yellow-400/70 hover:text-yellow-400">');

const reviewNoticeStorage = walletStorage.defineItem("local:skip_review_prompt_dismissed", {
    fallback: false
  });

const AdditionalNotices = () => {
    const [showNotice, setShowNotice] = createSignal(false);
    onMount(async () => {
      const hasDismissedNotice = await reviewNoticeStorage.getValue();
      setShowNotice(!hasDismissedNotice);
    });
    function dismissNotice() {
      setShowNotice(false);
      reviewNoticeStorage.setValue(true);
    }
    return createComponent(Show, {
      get when() {
        return showNotice();
      },
      get children() {
        var notice = reviewNotice(),
          icon = notice.firstChild,
          message = icon.nextSibling,
          dismissButton = message.nextSibling;
        dismissButton.$$click = dismissNotice;
        return notice;
      }
    });
  };

delegateEvents(["click"]);

const jupiterLendLink = template('<button class="transition-100 cursor-pointer font-medium underline underline-offset-2 hover:text-yellow-300">Jupiter Lend');

const assetRiskNotice = template('<div class="space-y-2 rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800">');

const useAssetRisk = tokens => ({
    isVisible: createMemo(() => tokens().some(token => token != null && token.tags?.includes("jup-lend-earn")))
  });

const AssetRiskWarning = props => {
    const {
      isVisible
    } = useAssetRisk(() => props.tokens);
    return createComponent(Show, {
      get when() {
        return isVisible();
      },
      get children() {
        var notice = assetRiskNotice();
        insert(notice, createComponent(Switch, {
          get children() {
            return [createComponent(Match, {
              get when() {
                return props.type === "send";
              },
              children: "You will not be able to withdraw your Jupiter Lend position if you transfer this token away."
            }), createComponent(Match, {
              get when() {
                return props.type === "swap";
              },
              get children() {
                return ["Use", " ", (() => {
                  var learnMoreButton = jupiterLendLink();
                  learnMoreButton.$$click = () => window.open(jupiterLinks.LEND("juplend_prompt"), "_blank");
                  return learnMoreButton;
                })(), " ", "to open or close your positions for more optimal prices."];
              }
            })];
          }
        }));
        return notice;
      }
    });
  };

delegateEvents(["click"]);

const TokenAccountWarning = createTokenAccountWarning({ Amount: CompactNumber });

export { AdditionalNotices, AssetRiskWarning, TokenAccountWarning, useAssetRisk };
