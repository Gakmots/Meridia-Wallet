import { t } from "../i18n/index.js";
import { UNSUPPORTED_TRANSACTION_VERSION } from "../../shared/hardware-transaction-version.js";
import { executeSignedTransaction, UncertainTransactionError } from "./execute-signed-transaction.js";

const uncertainSwapCodes = [-1000, -1001, -2000, -2001];

function protectsOriginalMinimum(original, fallback) {
  if (!fallback?.transaction || !fallback.requestId ||
      fallback.inAmount !== original.inAmount ||
      fallback.inputMint !== original.inputMint || fallback.outputMint !== original.outputMint) return false;
  const amounts = [original.otherAmountThreshold, fallback.otherAmountThreshold, fallback.outAmount];
  if (!amounts.every(amount => typeof amount === "string" && /^[0-9]+$/.test(amount))) return false;
  const [originalMinimum, fallbackMinimum, fallbackOutput] = amounts.map(BigInt);
  return originalMinimum > 0n && fallbackMinimum >= originalMinimum && fallbackOutput >= fallbackMinimum;
}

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
    return t`There's a ${loss}% difference between the USD value you pay and receive, meaning you're making an immediate loss with this swap.`;
  }
  return t("Price impact can't be estimated because one of these tokens has no USD price. Only swap if you understand the risk.");
}

export function createMarketSwapSubmit({
  getQuote, getAccount, isSubmitting, setSubmitting, setPolling,
  getSellAsset, getBuyAsset, getAmount, getSource, getHeaders,
  confirmPriceImpact, sign, execute, getFallbackQuote, report, showFailure, showUncertain, handleError, invalidate,
  solMint, formatAmount, setReceipt, clearAmount,
}) {
  return async function submitMarketSwap() {
    let quote = getQuote();
    const account = getAccount();
    if (isSubmitting() || !quote?.transaction || !quote.requestId || !account) return;

    setPolling(false);
    setSubmitting(true);
    const sell = getSellAsset();
    const buy = getBuyAsset();
    const headers = getHeaders();
    const details = {
      inputMint: sell?.id ?? "", outputMint: buy?.id ?? "",
      uiAmount: getAmount(), inputPrice: sell?.price, source: getSource(),
    };
    let phase = "sign";

    try {
      if (quote.priceImpact <= -50 && !await confirmPriceImpact(priceImpactWarning(quote))) return;

      let signedTransaction;
      try {
        signedTransaction = await sign(account, quote.transaction);
      } catch (error) {
        if (error?.code !== UNSUPPORTED_TRANSACTION_VERSION || !getFallbackQuote) throw error;
        const fallback = await getFallbackQuote(account, quote, details, headers);
        if (!protectsOriginalMinimum(quote, fallback)) {
          throw new Error("No compatible quote meets the original minimum output. Review a new quote.", { cause: error });
        }
        if (fallback.priceImpact <= -50 && !await confirmPriceImpact(priceImpactWarning(fallback))) return;
        quote = fallback;
        signedTransaction = await sign(account, quote.transaction);
      }
      phase = "execute";
      const reply = await executeSignedTransaction(execute, { requestId: quote.requestId, signedTransaction }, {
        headers, uncertainCodes: uncertainSwapCodes,
      });
      if (reply.code !== 0) {
        phase = "failed";
        report(swapMetric({ ...details, outcome: "execute_failed", signature: reply.signature, errorCode: reply.code }));
        showFailure(reply.signature);
        return;
      }

      report(swapMetric({ ...details, outcome: "success", signature: reply.signature ?? "" }));
      phase = "succeeded";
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
      if (error instanceof UncertainTransactionError && showUncertain) showUncertain(error.message, error.signature);
      else if (!handleError(error)) {
        console.error(error);
        showFailure();
      }
    } finally {
      setSubmitting(false);
      if (phase !== "sign") {
        invalidate(account.address, { mints: phase === "failed" ? [solMint] : [details.inputMint, details.outputMint] });
      }
      setPolling(true);
    }
  };
}
