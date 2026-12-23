/**
 * Margin and markup.
 *
 * Markup is profit as a percentage of cost. Margin is profit as a percentage
 * of price. They are different numbers for the same job, and a trade that adds
 * 20 percent to cost believing it has a 20 percent margin is actually running
 * at 16.67 percent. The gap is what this module exists to surface.
 *
 *   margin = markup / (100 + markup) * 100
 *   markup = margin / (100 - margin) * 100
 */

import { positive, nonNegative, inRange } from "./validate.ts";
import { round6 } from "./area.ts";

/** Markup percentage to the margin percentage it actually produces. */
export function markupToMargin(markupPct: number): number {
  nonNegative("markupPct", markupPct);
  return round6((markupPct / (100 + markupPct)) * 100);
}

/** Margin percentage to the markup percentage needed to reach it. */
export function marginToMarkup(marginPct: number): number {
  inRange("marginPct", marginPct, 0, 99.999999);
  return round6((marginPct / (100 - marginPct)) * 100);
}

/** Price from cost and markup. */
export function priceFromMarkup(costGbp: number, markupPct: number): number {
  positive("costGbp", costGbp);
  nonNegative("markupPct", markupPct);
  return round6(costGbp * (1 + markupPct / 100));
}

/** Price from cost and target margin. */
export function priceFromMargin(costGbp: number, marginPct: number): number {
  positive("costGbp", costGbp);
  inRange("marginPct", marginPct, 0, 99.999999);
  return round6(costGbp / (1 - marginPct / 100));
}

export interface ProfitGap {
  /** The percentage the user typed. */
  appliedMarkupPct: number;
  /** The margin that markup actually delivers. */
  actualMarginPct: number;
  /** Percentage points of margin lost by confusing the two. */
  gapPct: number;
  /** The markup that would have delivered the intended margin. */
  requiredMarkupPct: number;
  /** True when the two differ enough to be worth warning about. */
  alert: boolean;
  reason: string;
}

/**
 * Alert for a markup percentage applied in the belief it is a margin.
 * `alertThresholdPct` is in margin percentage points.
 */
export function profitGap(markupPct: number, alertThresholdPct = 1): ProfitGap {
  nonNegative("markupPct", markupPct);
  nonNegative("alertThresholdPct", alertThresholdPct);

  const actualMarginPct = markupToMargin(markupPct);
  const gapPct = round6(markupPct - actualMarginPct);
  const requiredMarkupPct = markupPct < 100 ? marginToMarkup(markupPct) : Number.POSITIVE_INFINITY;
  const alert = gapPct >= alertThresholdPct;

  return {
    appliedMarkupPct: markupPct,
    actualMarginPct,
    gapPct,
    requiredMarkupPct,
    alert,
    reason: alert
      ? `A ${markupPct}% markup is a ${actualMarginPct}% margin, ${gapPct} points short. A ${requiredMarkupPct}% markup is needed for a ${markupPct}% margin.`
      : `A ${markupPct}% markup is a ${actualMarginPct}% margin.`,
  };
}

/** Cash shortfall on a job priced by markup when a margin was intended. */
export function gapOnCost(costGbp: number, intendedMarginPct: number): number {
  positive("costGbp", costGbp);
  inRange("intendedMarginPct", intendedMarginPct, 0, 99.999999);
  return round6(
    priceFromMargin(costGbp, intendedMarginPct) - priceFromMarkup(costGbp, intendedMarginPct),
  );
}
