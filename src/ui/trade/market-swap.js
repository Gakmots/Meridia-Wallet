function swapMetric({ outcome, signature, errorCode, inputMint, outputMint, uiAmount, inputPrice, source }) {
  const amountUsd = Number(uiAmount) * (inputPrice ?? 0);
  return {
    outcome,
    signature: outcome === "sign_failed" ? null : signature || null,
    error_code: outcome === "execute_failed" ? errorCode ?? null : null,
    input_mint: inputMint,
    output_mint: outputMint,
    amount_usd: Number.isFinite(amountUsd) ? amountUsd : 0,
    ...(source && { source }),
  };
}

function priceImpactWarning(quote) {
  if (quote.inUsdValue > 0 && quote.outUsdValue > 0) {
    const loss = (-quote.priceImpact).toFixed(2);
    return `There's a ${loss}% difference between the USD value you pay and receive, meaning you're making an immediate loss with this swap.`;
  }
  return "Price impact can't be estimated because one of these tokens has no USD price. Only swap if you understand the risk.";
}

export function createMarketSwapSubmit({
  getQuote, getAccount, isSubmitting, setSubmitting, setPolling,
  getSellAsset, getBuyAsset, getAmount, getSource, getHeaders,
  confirmPriceImpact, sign, execute, report, showFailure, handleError, invalidate,
  solMint, formatAmount, setReceipt, clearAmount,
}) {
  return async function submitMarketSwap() {
    const quote = getQuote();
    const account = getAccount();
    if (isSubmitting() || !quote?.transaction || !quote.requestId || !account) return;

    setPolling(false);
    setSubmitting(true);
    const details = {
      inputMint: getSellAsset()?.id ?? "", outputMint: getBuyAsset()?.id ?? "",
      uiAmount: getAmount(), inputPrice: getSellAsset()?.price, source: getSource(),
    };
    let phase = "sign";

    try {
      if (quote.priceImpact <= -50 && !await confirmPriceImpact(priceImpactWarning(quote))) return;

      const signedTransaction = await sign(account, quote.transaction);
      phase = "execute";
      const reply = await execute({ requestId: quote.requestId, signedTransaction }, getHeaders());
      if (reply.code !== 0) {
        phase = "failed";
        report(swapMetric({ ...details, outcome: "execute_failed", signature: reply.signature, errorCode: reply.code }));
        showFailure();
        return;
      }

      report(swapMetric({ ...details, outcome: "success", signature: reply.signature ?? "" }));
      phase = "succeeded";
      const sell = getSellAsset();
      const buy = getBuyAsset();
      setReceipt({
        sellId: sell.id, sellSymbol: sell.symbol || sell.id.slice(0, 4), sellIcon: sell.icon,
        sellAmount: Number(formatAmount(reply.inputAmountResult ?? quote.inAmount, sell.decimals, sell.scaledUiMultiplier)),
        buyId: buy.id, buySymbol: buy.symbol || buy.id.slice(0, 4), buyIcon: buy.icon,
        buyAmount: Number(formatAmount(reply.outputAmountResult ?? quote.outAmount, buy.decimals, buy.scaledUiMultiplier)),
        signature: reply.signature ?? "",
        timestamp: new Date().toISOString(),
      });
      clearAmount();
    } catch (error) {
      if (phase === "succeeded") {
        console.error("Failed to update the completed swap UI", error);
        return;
      }
      report(swapMetric({ ...details, outcome: phase === "sign" ? "sign_failed" : "execute_failed" }));
      console.error(error);
      if (!handleError(error)) showFailure();
    } finally {
      setSubmitting(false);
      if (phase !== "sign") {
        invalidate(account.address, { mints: phase === "failed" ? [solMint] : [details.inputMint, details.outputMint] });
      }
      setPolling(true);
    }
  };
}
