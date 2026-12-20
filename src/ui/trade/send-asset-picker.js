import { BalanceAmount, Percentage } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { TokenImage } from "../components/token-image.js";
import { batch, createComponent, createMemo, createRenderEffect, createSignal, delegateEvents, For, insert, onMount, setAttribute, Show, template } from "../extension-messenger.js";
import { wellKnownTokens } from "../portfolio/token-constants.js";
import { PageHeader } from "../router/wallet-header.js";
import { useTokenPortfolio } from "../runtime/wallet-data.js";
import { useSend } from "./send-route-context.js";
import { sendViews } from "./send-state.js";
import { isFrozenIssue, tokenAccountIssue } from "./token-account.js";

function FrozenAccountBadge() {
  const badge = document.createElement("span");
  badge.className = "shrink-0 rounded bg-yellow-900/15 px-1 py-0.5 text-xs leading-none text-yellow-400 ring-1 ring-yellow-800";
  badge.textContent = "Frozen";
  return badge;
}

const clearSearchIcon = template('<button class="i-tabler:x transition-100 mr-3 size-4 flex-none cursor-pointer text-zinc-500 hover:text-zinc-50">');

const endOfAssetsNotice = template('<div class="border-t border-zinc-800 p-3 text-center text-zinc-600">No more tokens');

const assetPickerLayout = template('<div><div class="px-4 pt-4"></div><div class=p-4><div class="transition-100 flex items-center rounded-xl bg-zinc-900 ring-1"><div class="flex items-center justify-center pr-2.5 pl-3.5"><div class="i-tabler:search size-5.5 text-zinc-500"></div></div><input class="w-full py-3 pr-3 outline-none [&amp;::-webkit-search-cancel-button]:appearance-none"placeholder="Search token name / symbol / address"type=search id=asset-input autocomplete=off autocorrect=off></div></div><div class>');

const verifiedAssetIcon = template('<div class="i-tabler:rosette-discount-check text-primary-200 size-4 shrink-0">');

const assetRowTemplate = template('<button class="transition-100 flex h-15 w-full cursor-pointer items-center gap-4 px-4 text-left hover:bg-zinc-900"><div class="min-w-0 space-y-0.5"><div class="flex items-center gap-1"><div class="truncate pb-0.5 leading-none font-semibold"></div></div><div class="flex gap-1"><div class="text-sm leading-none text-zinc-400"></div><div class="text-sm leading-none text-zinc-400"></div></div></div><div class=flex-1></div><div class="space-y-0.5 text-right"><div class="leading-none font-medium"></div><div class="text-sm leading-none text-zinc-400">');

const assetSearchField = "asset-input";

const SendAssetPicker = () => {
    const {
        selectedAsset,
        setMint,
        setView
      } = useSend(),
      portfolio = useTokenPortfolio(),
      [search, setSearch] = createSignal(""),
      filteredTokens = createMemo(() => {
        const keyword = search().trim().toLowerCase();
        return portfolio.data?.tokens.filter(token => token.amount > 0 && (token.symbol.toLowerCase().includes(keyword) || token.id.toLowerCase().includes(keyword))) ?? [];
      }),
      restrictedMints = createMemo(() => new Set(portfolio.data?.tokens.filter(token => {
        const issue = tokenAccountIssue(token, "spend", wellKnownTokens.SOL.id);
        return isFrozenIssue(issue);
      }).map(token => token.id))),
      [isSearchFocused, setSearchFocused] = createSignal(false);
    function selectAsset(mint) {
      batch(() => {
        setMint(mint);
        setView(sendViews.FORM);
      });
    }
    onMount(() => document.getElementById(assetSearchField)?.focus());
    return (() => {
      var picker = assetPickerLayout(),
        heading = picker.firstChild,
        searchArea = heading.nextSibling,
        searchField = searchArea.firstChild,
        searchIcon = searchField.firstChild,
        searchInput = searchIcon.nextSibling,
        results = searchArea.nextSibling;
      insert(heading, createComponent(PageHeader, {
        title: "Select Asset",
        onBack: () => setView(sendViews.FORM)
      }));
      searchInput.$$focusout = () => setSearchFocused(false);
      searchInput.$$focusin = () => setSearchFocused(true);
      searchInput.$$input = event => setSearch(event.currentTarget.value);
      setAttribute(searchInput, "spellcheck", false);
      insert(searchField, createComponent(Show, {
        get when() {
          return search();
        },
        get children() {
          var clearButton = clearSearchIcon();
          clearButton.$$click = () => {
            setSearch("");
            document.getElementById(assetSearchField)?.focus();
          };
          clearButton.$$mousedown = event => event.preventDefault();
          return clearButton;
        }
      }), null);
      insert(results, createComponent(For, {
        get each() {
          return filteredTokens();
        },
        children: ({
          icon,
          id: mint,
          symbol,
          amount,
          value,
          price,
          priceChange: showPrice,
          isVerified
        }) => (() => {
          var row = assetRowTemplate(),
            tokenDetails = row.firstChild,
            tokenTitle = tokenDetails.firstChild,
            symbolLabel = tokenTitle.firstChild,
            marketData = tokenTitle.nextSibling,
            priceLabel = marketData.firstChild,
            priceSeparator = priceLabel.nextSibling,
            spacer = tokenDetails.nextSibling,
            amountColumn = spacer.nextSibling,
            tokenAmount = amountColumn.firstChild,
            fiatAmount = tokenAmount.nextSibling;
          row.$$click = () => selectAsset(mint);
          insert(row, createComponent(TokenImage, {
            src: icon
          }), tokenDetails);
          insert(symbolLabel, () => symbol || mint.slice(0, 4));
          insert(tokenTitle, createComponent(Show, {
            when: isVerified,
            get children() {
              return verifiedAssetIcon();
            }
          }), null);
          insert(tokenTitle, createComponent(Show, {
            get when() {
              return restrictedMints().has(mint);
            },
            get children() {
              return createComponent(FrozenAccountBadge, {});
            }
          }), null);
          insert(priceLabel, createComponent(CompactNumber, {
            value: price,
            prefix: "$",
            type: "long"
          }));
          priceSeparator.classList.toggle("hidden", !showPrice);
          insert(priceSeparator, createComponent(Percentage, {
            value: showPrice
          }));
          insert(tokenAmount, createComponent(BalanceAmount, {
            value,
            prefix: "$",
            override: {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            }
          }));
          insert(fiatAmount, createComponent(BalanceAmount, {
            value: amount,
            showZero: true
          }));
          createRenderEffect(() => row.classList.toggle("bg-zinc-900/75", selectedAsset().id === mint));
          return row;
        })()
      }), null);
      insert(results, createComponent(Show, {
        get when() {
          return portfolio.data;
        },
        get children() {
          return endOfAssetsNotice();
        }
      }), null);
      createRenderEffect(previous => {
        var isBlurred = !isSearchFocused(),
          isFocused = !!isSearchFocused();
        isBlurred !== previous.e && searchField.classList.toggle("ring-zinc-800", previous.e = isBlurred);
        isFocused !== previous.t && searchField.classList.toggle("ring-primary-200", previous.t = isFocused);
        return previous;
      }, {
        e: undefined,
        t: undefined
      });
      createRenderEffect(() => searchInput.value = search());
      return picker;
    })();
  };

delegateEvents(["input", "focusin", "focusout", "mousedown", "click"]);

export { SendAssetPicker };
