import { useTokenPortfolio } from "../runtime/wallet-data.js";
import { useMetrics, useModal, walletStorage } from "../runtime/wallet-environment.js";
import { createReviewPrompt } from "../settings/review-prompt.js";
import { createReclaimSelection } from "./reclaim-selection.js";

const useReviewPrompt = createReviewPrompt({ storage: walletStorage, useMetrics, useModal });

const [ReclaimProvider, useReclaim] = createReclaimSelection(useTokenPortfolio);

export { ReclaimProvider, useReclaim, useReviewPrompt };
