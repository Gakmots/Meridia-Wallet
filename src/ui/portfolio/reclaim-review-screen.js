import { ApprovalButtons } from "../approvals/approval-controls.js";
import { BalanceAmount } from "../components/amount-display.js";
import { CompactNumber } from "../components/compact-number.js";
import { ShortAddress } from "../components/short-address.js";
import { batch, classList, createComponent, createMemo, createRenderEffect, createSignal, delegateEvents, For, insert, Match, memo, onMount, Show, Switch, template } from "../extension-messenger.js";
import { startOwnedTimer } from "../runtime/owned-browser-effects.js";
import { useBlockExplorer, useMetrics, useWallet, WalletClient, walletEventTypes } from "../runtime/wallet-environment.js";
import { Collapsible } from "../vendor/overlay-primitives.js";
import { useNavigate } from "../vendor/router.js";
import { WalletRoute } from "../wallet-routes.js";
import { useInvalidatePortfolio } from "./invalidate-portfolio.js";
import { executeReclaim } from "./reclaim-api.js";
import { useReclaim, useReviewPrompt } from "./reclaim-context.js";
import { useReclaimQuote } from "./reclaim-quote.js";
import { reclaimViews } from "./reclaim-selection.js";
import { reclaimChangedMints, signHardwareReclaims } from "./reclaim-signing.js";

const accountCountLabel = template("<div>");

const proceedsLayout = template('<div class="flex flex-col items-end"><div class="leading-4 text-zinc-50">');

const quotePlaceholder = template('<div class="h-6 w-24 animate-pulse rounded bg-zinc-800">');

const costLayout = template('<div class="flex flex-col items-end">');

const sendingIcon = template('<div class="bg-primary-200/10 flex size-16 items-center justify-center rounded-full"><div class="i-tabler:loader-2 text-primary-200 size-10 animate-spin">');

const successIcon = template('<div class="flex size-16 items-center justify-center rounded-full bg-green-400/10"><div class="i-tabler:check size-10 text-green-400">');

const errorIcon = template('<div class="flex size-16 items-center justify-center rounded-full bg-red-400/10"><div class="i-tabler:x size-10 text-red-400">');

const reclaimIcon = template('<div class="bg-primary-200/10 flex size-16 items-center justify-center rounded-full"><div class="i-tabler:recycle text-primary-200 size-10">');

const irreversibleNotice = template('<div class="rounded-xl bg-yellow-900/15 px-4 py-3 text-sm text-yellow-400 ring-1 ring-yellow-800">This action cannot be reversed, please check the details carefully before proceeding.');

const reviewLayout = template('<div class="flex flex-1 flex-col p-4 pb-8"><div class="mb-5 flex flex-col items-center justify-center"><div class=my-6></div><div class="text-2xl font-semibold"></div><div class="mt-2 font-medium text-zinc-400"></div></div><div class="mb-4 divide-y divide-zinc-800 overflow-hidden rounded-xl bg-zinc-900"></div><div class=flex-1>');

const summaryRow = template('<div class="flex h-13 items-center justify-between px-4"><div class=text-zinc-400></div><div class=font-medium>');

const explorerLinkRow = template('<div class="flex items-center justify-between px-4 py-3"><div class=text-zinc-400></div><button class="text-primary-200 group flex cursor-pointer items-center font-medium"><div class="i-tabler:external-link mr-1 size-4.5">');

const accountActionsLabel = template('<div class=space-y-0.5><div class="text-sm font-medium">Accounts to reclaim</div><div class="text-xs text-zinc-400"> partial · <!> close');

const accountsToggleLabel = template('<div class="flex items-center gap-2"><div class="text-sm font-medium"></div><div class="i-tabler:chevron-down transition-100 ui-expanded:rotate-180 size-4 text-zinc-400">');

const reclaimAccountsList = template('<div class="divide-y divide-zinc-800 border-t border-zinc-800">');

const skippedAccountsNotice = template('<div class="text-sm text-zinc-400">Some selected accounts were skipped. Only the accounts in this list are included.');

const accountBreakdown = template('<div class="mb-4 space-y-3">');

const staysOpenLabel = template('<div class="text-xs text-zinc-400">Account stays open');

const reclaimAccountRow = template('<div class="flex h-13 items-center justify-between gap-3 px-4 text-sm"><div class=min-w-0><div class="truncate font-medium"></div><div class=text-zinc-400></div></div><div class="shrink-0 space-y-1 text-right"><div class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium">');

const ReclaimReview = () => {
  const { setView, selectedTokens, solPrice } = useReclaim();
  const { selectedAccount } = useWallet();
  const { openExplorer } = useBlockExplorer();
  const { sendEvent } = useMetrics();
  const { showRatePrompt } = useReviewPrompt();
  const owner = createMemo(() => selectedAccount()?.address);
  const usesHardware = createMemo(() => ["ledger", "keystone", "trezor"].includes(selectedAccount()?.type ?? ""));
  const navigate = useNavigate();
  const invalidatePortfolio = useInvalidatePortfolio();
  const [executionState, setExecutionState] = createSignal(null);
  const [signatures, setSignatures] = createSignal([]);
  const [executionError, setExecutionError] = createSignal(null);
  const [completedAccounts, setCompletedAccounts] = createSignal(null);
  const { quote, isRefreshing, error: quoteError, canApprove, cacheDeadline, approve, refresh: refreshQuote } = useReclaimQuote({
    owner,
    mints: () => selectedTokens().map(token => token.id),
    hardware: usesHardware
  });
  const isPartial = createMemo(() => {
    const count = completedAccounts();
    return count !== null && count < (quote()?.accounts.length ?? 0);
  });
  const stage = createMemo(() => {
    if (executionState()) return executionState();
    if (quoteError()) return "simulation_error";
    return quote() ? "simulation_success" : "idle";
  });
  const error = createMemo(() => executionError() ?? quoteError());
  const [submittedTokens, setSubmittedTokens] = createSignal(null);
  const displayedTokens = createMemo(() => submittedTokens() ?? selectedTokens());
  const totalSol = createMemo(() => Number(quote()?.netLamportsReclaimed ?? 0) / 1e9);
  const actionCounts = createMemo(() => {
    const accounts = quote()?.accounts ?? [];
    return {
      partial: accounts.filter(account => account.action === "excess").length,
      close: accounts.filter(account => account.action === "close").length
    };
  });
  startOwnedTimer(() => {
    if (stage() === "simulation_success") refreshQuote();
  }, 10_000, setInterval);
  onMount(refreshQuote);

  async function submitReclaim() {
    if (stage() !== "simulation_success") return;
    if (usesHardware()) setCompletedAccounts(0);
    const approvedQuote = approve();
    if (!approvedQuote) {
      setExecutionState("tx_error");
      return;
    }
    setExecutionState("tx_sending");
    sendEvent(walletEventTypes.RECLAIM_INITIATED, {
      n_accounts: approvedQuote.accounts.length,
      total_value_sol: totalSol()
    });
    setSubmittedTokens(selectedTokens());
    const signerAddress = owner();
    const changedMints = reclaimChangedMints(approvedQuote.accounts, selectedTokens());
    const signingOptions = {
      origin: window.location.origin,
      signerAddress,
      skipApproval: true,
      forcePopup: true
    };
    const addSignature = signature => setSignatures(previous => [...previous, signature]);
    let shouldInvalidate = false;
    try {
      if (usesHardware()) {
        await signHardwareReclaims({
          quote: approvedQuote,
          cacheDeadline: cacheDeadline(),
          async sign(preparedTransaction, devicePrepared) {
            const { signedTransactions, lastValidBlockHeight } = await WalletClient.signTransactions({
              ...signingOptions,
              transactions: [preparedTransaction.transaction],
              refreshBlockhash: true,
              devicePrepared
            });
            shouldInvalidate = true;
            const [signedTransaction] = signedTransactions;
            if (!signedTransaction || !lastValidBlockHeight) {
              throw new Error("Unable to refresh the reclaim transaction. Please try again.");
            }
            return { signedTransaction, lastValidBlockHeight };
          },
          execute: executeReclaim,
          onSignature: addSignature,
          onProgress: setCompletedAccounts
        });
      } else {
        const { signedTransactions } = await WalletClient.signTransactions({
          ...signingOptions,
          transactions: approvedQuote.transactions.map(entry => entry.transaction)
        });
        shouldInvalidate = true;
        for (const [index, { requestId }] of approvedQuote.transactions.entries()) {
          const result = await executeReclaim({
            requestId,
            signedTransaction: signedTransactions[index]
          });
          if (result.signature) addSignature(result.signature);
          if (result.code !== 0) throw new Error(result.error ?? "Transaction failed");
        }
      }
      sendEvent(walletEventTypes.RECLAIM_COMPLETED, {
        n_accounts: approvedQuote.accounts.length,
        value_reclaimed_sol: totalSol(),
        outcome: "success"
      });
      setExecutionState("tx_success");
      showRatePrompt();
    } catch (failure) {
      console.error(failure);
      const completed = completedAccounts();
      if (completed) {
        sendEvent(walletEventTypes.RECLAIM_COMPLETED, {
          n_accounts: completed,
          value_reclaimed_sol: undefined,
          outcome: "partial"
        });
      }
      batch(() => {
        setExecutionState("tx_error");
        setExecutionError(failure instanceof Error ? failure.message : "Transaction failed");
      });
    } finally {
      if (shouldInvalidate) invalidatePortfolio(signerAddress, { mints: changedMints });
    }
  }
  const summary = createMemo(() => {
    const activeQuote = quote(),
      accountCount = activeQuote?.accounts.length,
      proceedsSol = totalSol(),
      proceedsUsd = activeQuote?.netReclaimedUsdAmount ?? totalSol() * solPrice(),
      gasUsd = activeQuote ? activeQuote.gasCostUsdAmount ?? Number(activeQuote.gasCostLamports ?? 0) / 1e9 * solPrice() : null,
      gasSol = activeQuote ? Number(activeQuote.gasCostLamports ?? 0) / 1e9 : null,
      partiallyReclaimed = stage() === "tx_error" && isPartial();
    return [{
      title: "Accounts",
      value: (() => {
        var label = accountCountLabel();
        insert(label, (() => {
          var partial = memo(() => !!isPartial());
          return () => partial() ? `${completedAccounts()} of ${accountCount} reclaimed` : accountCount ?? "—";
        })());
        return label;
      })()
    }, {
      title: "Net Reclaim",
      value: createComponent(Switch, {
        get children() {
          return [createComponent(Match, {
            when: partiallyReclaimed,
            children: "—"
          }), createComponent(Match, {
            when: gasUsd !== null,
            get children() {
              var proceeds = proceedsLayout(),
                solLabel = proceeds.firstChild;
              insert(solLabel, createComponent(BalanceAmount, {
                value: proceedsSol,
                suffix: " SOL",
                showZero: true,
                override: {
                  minimumFractionDigits: 6,
                  maximumFractionDigits: 6
                }
              }));
              insert(proceeds, createComponent(CompactNumber, {
                class: "text-sm font-normal text-zinc-400",
                type: "compact",
                value: proceedsUsd,
                prefix: "$"
              }), null);
              return proceeds;
            }
          }), createComponent(Match, {
            when: true,
            get children() {
              return quotePlaceholder();
            }
          })];
        }
      })
    }, {
      title: "Network Fee",
      value: createComponent(Switch, {
        get children() {
          return [createComponent(Match, {
            when: partiallyReclaimed,
            children: "—"
          }), createComponent(Match, {
            when: gasUsd !== null,
            get children() {
              var cost = costLayout();
              insert(cost, createComponent(CompactNumber, {
                class: "leading-4 text-zinc-50",
                type: "compact",
                value: gasUsd ?? 0,
                prefix: "$"
              }), null);
              insert(cost, createComponent(BalanceAmount, {
                class: "text-sm font-normal text-zinc-400",
                value: gasSol ?? 0,
                suffix: " SOL",
                override: {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 6
                },
                showZero: true
              }), null);
              return cost;
            }
          }), createComponent(Match, {
            when: true,
            get children() {
              return quotePlaceholder();
            }
          })];
        }
      })
    }];
  });
  return (() => {
    var screen = reviewLayout(),
      status = screen.firstChild,
      statusIcon = status.firstChild,
      statusTitle = statusIcon.nextSibling,
      statusDescription = statusTitle.nextSibling,
      summaryArea = status.nextSibling,
      footerSpacer = summaryArea.nextSibling;
    insert(statusIcon, createComponent(Switch, {
      get children() {
        return [createComponent(Match, {
          get when() {
            return stage() === "tx_sending";
          },
          get children() {
            return sendingIcon();
          }
        }), createComponent(Match, {
          get when() {
            return stage() === "tx_success";
          },
          get children() {
            return successIcon();
          }
        }), createComponent(Match, {
          get when() {
            return stage() === "simulation_error" || stage() === "tx_error";
          },
          get children() {
            return errorIcon();
          }
        }), createComponent(Match, {
          when: true,
          get children() {
            return reclaimIcon();
          }
        })];
      }
    }));
    insert(statusTitle, createComponent(Switch, {
      get children() {
        return [createComponent(Match, {
          get when() {
            return stage() === "tx_sending";
          },
          children: "Reclaiming..."
        }), createComponent(Match, {
          get when() {
            return memo(() => stage() === "tx_error")() && (completedAccounts() ?? 0) > 0;
          },
          children: "Partially Reclaimed SOL"
        }), createComponent(Match, {
          get when() {
            return stage() === "tx_success";
          },
          children: "SOL Reclaimed"
        }), createComponent(Match, {
          get when() {
            return stage() === "simulation_error" || stage() === "tx_error";
          },
          children: "Failed to Reclaim SOL"
        }), createComponent(Match, {
          when: true,
          children: "Reclaim SOL"
        })];
      }
    }));
    insert(statusDescription, createComponent(Switch, {
      get children() {
        return [createComponent(Match, {
          get when() {
            return stage() === "simulation_error" || stage() === "tx_error";
          },
          get children() {
            return error() ?? "An error occurred";
          }
        }), createComponent(Match, {
          when: true,
          get children() {
            return createComponent(Show, {
              get when() {
                return quote();
              },
              fallback: "Preparing reclaim...",
              children: activeQuote => [memo(() => activeQuote().accounts.length), " account", memo(() => activeQuote().accounts.length === 1 ? "" : "s"), " ·", " ", createComponent(BalanceAmount, {
                get value() {
                  return totalSol();
                },
                suffix: " SOL",
                showZero: true,
                override: {
                  minimumFractionDigits: 6,
                  maximumFractionDigits: 6
                }
              })]
            });
          }
        })];
      }
    }));
    insert(summaryArea, createComponent(For, {
      get each() {
        return summary();
      },
      children: ({
        title,
        value
      }) => (() => {
        var row = summaryRow(),
          titleCell = row.firstChild,
          valueCell = titleCell.nextSibling;
        insert(titleCell, title);
        insert(valueCell, value);
        return row;
      })()
    }), null);
    insert(summaryArea, createComponent(For, {
      get each() {
        return signatures();
      },
      children: (signature, index) => (() => {
        var row = explorerLinkRow(),
          titleCell = row.firstChild,
          explorerButton = titleCell.nextSibling;

        insert(titleCell, (() => {
          var hasMultipleSignatures = memo(() => signatures().length > 1);
          return () => hasMultipleSignatures() ? `Transaction ${index() + 1}` : "Transaction";
        })());
        explorerButton.$$click = () => openExplorer({
          type: "tx",
          value: signature
        });
        insert(explorerButton, createComponent(ShortAddress, {
          address: signature,
          class: "border-b border-dashed group-hover:border-solid"
        }), null);
        return row;
      })()
    }), null);
    insert(screen, createComponent(Show, {
      get when() {
        return quote();
      },
      children: activeQuote => (() => {
        var breakdown = accountBreakdown();
        insert(breakdown, createComponent(Collapsible, {
          class: "overflow-hidden rounded-xl bg-zinc-900",
          get children() {
            return [createComponent(Collapsible.Trigger, {
              class: "transition-100 flex h-13 w-full cursor-pointer items-center justify-between gap-3 px-4 text-left hover:bg-zinc-800/50",
              get children() {
                return [(() => {
                  var actions = accountActionsLabel(),
                    actionsTitle = actions.firstChild,
                    actionTotals = actionsTitle.nextSibling,
                    partialText = actionTotals.firstChild,
                    closedMarker = partialText.nextSibling;

                  insert(actionTotals, () => actionCounts().partial, partialText);
                  insert(actionTotals, () => actionCounts().close, closedMarker);
                  return actions;
                })(), (() => {
                  var toggleLabel = accountsToggleLabel(),
                    toggleCount = toggleLabel.firstChild;
                  insert(toggleCount, () => activeQuote().accounts.length);
                  return toggleLabel;
                })()];
              }
            }), createComponent(Collapsible.Content, {
              class: "ui-expanded:animate-[collapsible-slide-down_100ms] animate-[collapsible-slide-up_100ms] overflow-hidden",
              get children() {
                var accountsList = reclaimAccountsList();
                insert(accountsList, createComponent(For, {
                  get each() {
                    return activeQuote().accounts;
                  },
                  children: account => (() => {
                    var row = reclaimAccountRow(),
                      tokenColumn = row.firstChild,
                      tokenLabel = tokenColumn.firstChild,
                      addressLabel = tokenLabel.nextSibling,
                      actionColumn = tokenColumn.nextSibling,
                      actionBadge = actionColumn.firstChild;
                    insert(tokenLabel, () => displayedTokens().find(token => token.id === account.mint)?.symbol || account.mint.slice(0, 4));
                    insert(addressLabel, createComponent(ShortAddress, {
                      get address() {
                        return account.account;
                      }
                    }));
                    insert(actionBadge, () => account.action === "close" ? "Close account" : "Partial reclaim");
                    insert(actionColumn, createComponent(Show, {
                      get when() {
                        return account.action === "excess";
                      },
                      get children() {
                        return staysOpenLabel();
                      }
                    }), null);
                    createRenderEffect(previousClasses => classList(actionBadge, {
                      "bg-primary-200/10 text-primary-200": account.action === "excess",
                      "bg-zinc-800 text-zinc-300": account.action === "close"
                    }, previousClasses));
                    return row;
                  })()
                }));
                return accountsList;
              }
            })];
          }
        }), null);
        insert(breakdown, createComponent(Show, {
          get when() {
            return activeQuote().skippedMints?.length;
          },
          get children() {
            return skippedAccountsNotice();
          }
        }), null);
        return breakdown;
      })()
    }), footerSpacer);
    insert(screen, createComponent(Show, {
      get when() {
        return memo(() => stage() !== "tx_success")() && stage() !== "tx_error";
      },
      get children() {
        return irreversibleNotice();
      }
    }), null);
    insert(screen, createComponent(ApprovalButtons, {
      get onCancelClick() {
        return stage() === "tx_success" ? () => navigate(WalletRoute.HOME) : () => setView(reclaimViews.SELECT);
      },
      onApproveClick: submitReclaim,
      get cancelTitle() {
        return stage() === "tx_success" ? "Close" : "Back";
      },
      approveTitle: "Reclaim SOL",
      get isApproveDisabled() {
        return stage() !== "simulation_success" || !canApprove();
      },
      get isApproveLoading() {
        return memo(() => !!isRefreshing())() && !canApprove();
      }
    }), null);
    return screen;
  })();
};

delegateEvents(["click"]);

export { ReclaimReview };
