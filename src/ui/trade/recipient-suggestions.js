import { isAddress as isSolanaAddress } from "../../shared/solana-kit.js";
import { AddressTags } from "../accounts/wallet-account-list.js";
import { ShortAddress } from "../components/short-address.js";
import { Tooltip } from "../components/tooltip.js";
import { Avatar } from "../components/wallet-avatar.js";
import { className, createComponent, createEffect, createMemo, createRenderEffect, createSelector, createSignal, delegateEvents, Index, insert, memo, onMount, use as runtimeUse, Show, template } from "../extension-messenger.js";
import { observeEvent } from "../runtime/owned-browser-effects.js";
import { useContacts } from "../runtime/wallet-data.js";
import { useWallet, walletViewMode } from "../runtime/wallet-environment.js";
import { WalletViewMode } from "../runtime/wallet-view-client.js";
import { mergeClasses } from "../vendor/classes.js";
import { useNavigate } from "../vendor/router.js";
import { isSupportedRecipientDomain, isValidRecipient, recipientError } from "./recipient-domain.js";
import { createRecipientField } from "./recipient-field.js";
import { ResolvedAddress } from "./resolved-address-notice.js";

const collectRecipientMatches = ({
    input,
    recent,
    saved,
    wallets,
    selectedAddress,
    recentLimit
  }) => {
    const query = input.toLowerCase();
    if (isSolanaAddress(input) || isSupportedRecipientDomain(query)) return [];
    const seen = new Set([selectedAddress]),
      collectUnique = (entries, limit) => {
        const matches = entries.flatMap(({
          address,
          label
        }) => {
          const labelMatch = query ? matchRecipientLabel(label, query) : undefined;
          return seen.has(address) || query && !labelMatch ? [] : [{
            address,
            label,
            labelMatch
          }];
        }).slice(0, limit);
        matches.forEach(({
          address
        }) => seen.add(address));
        return matches;
      };
    return [{
      title: "Recent",
      rows: query ? [] : collectUnique(recent, recentLimit)
    }, {
      title: "Contacts",
      rows: collectUnique(saved)
    }, {
      title: "Your wallets",
      rows: collectUnique(wallets.filter(({
        type
      }) => type !== "readonly"))
    }].filter(group => group.rows.length > 0);
  };

const matchRecipientLabel = (label, query) => {
    const lowercaseIndex = label?.toLowerCase().indexOf(query) ?? -1;
    if (!label || lowercaseIndex === -1) return;
    const originalIndex = lowercaseOffset => {
      let offset = 0;
      for (; label.slice(0, offset).toLowerCase().length < lowercaseOffset;) offset++;
      return offset;
    };
    return {
      start: originalIndex(lowercaseIndex),
      end: originalIndex(lowercaseIndex + query.length)
    };
  };

const matchHighlight = template("<span class=text-primary-200>");

const recipientSuggestionsLayout = template('<div class="absolute inset-x-0 top-full z-50 mt-1 divide-y divide-zinc-800 overflow-y-auto overscroll-contain rounded-xl bg-zinc-900 pb-1 shadow-xl ring-1 ring-zinc-700">');

const recipientSuggestionAvatar = template('<div><div class="sticky top-0 z-1 flex h-7 items-center bg-zinc-900 px-3 text-xs font-medium text-zinc-400">');

const suggestionContent = template('<div><div class="min-w-0 text-sm">');

const suggestionHeading = template('<div class="flex items-center font-semibold"><span class=truncate>');

const contactPageSize = walletViewMode === WalletViewMode.SIDE_PANEL ? 5 : 3;

const suggestionViewportHeight = 128;

const maxRecipients = 8;

const useRecipientSuggestions = (input, onChange) => {
    const contacts = useContacts(),
      {
        accounts,
        selectedAccount
      } = useWallet(),
      [activeAddress, setActiveAddress] = createSignal(),
      [isOpen, setOpen] = createSignal(false),
      isActive = createSelector(activeAddress),
      groups = createMemo(() => isOpen() ? collectRecipientMatches({
        input: input(),
        recent: contacts.data?.recent ?? [],
        saved: contacts.data?.saved ?? [],
        wallets: accounts(),
        selectedAddress: selectedAccount()?.address,
        recentLimit: contactPageSize
      }) : []),
      rows = createMemo(() => groups().flatMap(group => group.rows)),
      activeIndex = createMemo(() => rows().findIndex(entry => entry.address === activeAddress())),
      pick = address => {
        setOpen(false);
        onChange(address);
      },
      onKeyDown = event => {
        const rowCount = rows().length,
          index = activeIndex();
        if (!(!rowCount || event.isComposing)) switch (event.key) {
          case "ArrowDown":
            event.preventDefault(), setActiveAddress(rows()[Math.min(index + 1, rowCount - 1)].address);
            break;
          case "ArrowUp":
            event.preventDefault(), setActiveAddress(rows()[Math.max(index - 1, 0)].address);
            break;
          case "Enter":
            index !== -1 && (event.preventDefault(), pick(rows()[index].address));
            break;
          case "Escape":
            event.preventDefault(), setOpen(false);
            break;
        }
      },
      open = () => {
        setActiveAddress(undefined);
        setOpen(true);
      };
    return {
      groups,
      isActive,
      onKeyDown,
      onInput: event => {
        open();
        onChange(event.currentTarget.value);
      },
      onFocus: open,
      onBlur: () => setOpen(false),
      pick
    };
  };

const RecipientSuggestion = (label, match) => {
    const {
      start,
      end
    } = match ?? {
      start: label.length,
      end: label.length
    };
    return [memo(() => label.slice(0, start)), (() => {
      var highlight = matchHighlight();
      insert(highlight, () => label.slice(start, end));
      return highlight;
    })(), memo(() => label.slice(end))];
  };

const RecipientSuggestions = props => {
    const [maxHeight, setMaxHeight] = createSignal(suggestionViewportHeight),
      adjustHeight = panel => {
        const bottom = document.querySelector("[data-bottom-bar]")?.getBoundingClientRect().top ?? window.innerHeight;
        setMaxHeight(Math.max(suggestionViewportHeight, bottom - panel.getBoundingClientRect().top - maxRecipients));
      };
    return createComponent(Show, {
      get when() {
        return props.suggestions.groups().length > 0;
      },
      get children() {
        var panel = recipientSuggestionsLayout();
        panel.$$mousedown = event => event.preventDefault();
        runtimeUse(event => onMount(() => {
          const resize = () => adjustHeight(event);
          resize();
          observeEvent(window, "resize", resize);
        }), panel);
        insert(panel, createComponent(Index, {
          get each() {
            return props.suggestions.groups();
          },
          children: group => (() => {
            var section = recipientSuggestionAvatar(),
              heading = section.firstChild;
            insert(heading, () => group().title);
            insert(section, createComponent(Index, {
              get each() {
                return group().rows;
              },
              children: entry => (() => {
                var row = suggestionContent(),
                  rowText = row.firstChild;
                row.$$click = () => props.suggestions.pick(entry().address);
                runtimeUse(element => createEffect(() => {
                  props.suggestions.isActive(entry().address) && element.scrollIntoView({
                    block: "nearest"
                  });
                }), row);
                insert(row, createComponent(Avatar, {
                  get id() {
                    return entry().address;
                  },
                  class: "size-6.5 shrink-0"
                }), rowText);
                insert(rowText, createComponent(Show, {
                  get when() {
                    return entry().label;
                  },
                  children: label => (() => {
                    var labelLine = suggestionHeading(),
                      labelText = labelLine.firstChild;
                    insert(labelText, () => RecipientSuggestion(label(), entry().labelMatch));
                    insert(labelLine, createComponent(AddressTags, {
                      get address() {
                        return entry().address;
                      },
                      class: "shrink-0"
                    }), null);
                    return labelLine;
                  })()
                }), null);
                insert(rowText, createComponent(ShortAddress, {
                  get address() {
                    return entry().address;
                  },
                  get class() {
                    return mergeClasses("border-b border-dashed border-zinc-500 text-zinc-400", {
                      "text-xs": !!entry().label
                    });
                  }
                }), null);
                createRenderEffect(() => className(row, mergeClasses("transition-100 flex h-12 scroll-mt-7 cursor-pointer items-center gap-3 px-3 hover:bg-zinc-800/75", {
                  "bg-zinc-800": props.suggestions.isActive(entry().address)
                })));
                return row;
              })()
            }), null);
            return section;
          })()
        }));
        createRenderEffect(height => (height = `${maxHeight()}px`) != null ? panel.style.setProperty("max-height", height) : panel.style.removeProperty("max-height"));
        return panel;
      }
    });
  };

delegateEvents(["mousedown", "click"]);

const RecipientField = createRecipientField({
  AddressTags, ResolvedAddress, Suggestions: RecipientSuggestions, Tooltip,
  isValidRecipient, recipientError, useNavigate, useSuggestions: useRecipientSuggestions,
});

export { RecipientField };
