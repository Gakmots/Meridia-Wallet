import assert from "node:assert/strict";
import test from "node:test";
import { interpolatePortfolioHistory } from "../src/ui/portfolio/history-series.js";

test("history interpolation fills gaps and leaves unavailable early samples blank", () => {
  const now = new Date("2026-01-01T00:06:20Z");
  const points = interpolatePortfolioHistory([
    { time: "2026-01-01T00:02:30Z", value: 11 },
    { time: "2026-01-01T00:03:00Z", value: 20 },
    { time: "2026-01-01T00:04:00Z", value: Number.NaN },
    { time: "2026-01-01T00:06:00Z", value: 200 },
  ], 50, { slotMs: 60_000, slots: 5 }, now);
  assert.deepEqual(points.map(({ value, isInterpolated }) => [value, isInterpolated]), [
    [undefined, false], [20, false], [30, true], [40, true], [50, false],
  ]);
});
