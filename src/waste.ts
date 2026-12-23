/**
 * Layout waste and spare stock.
 *
 * The layout factor covers the cuts the pattern itself forces. It does not
 * cover the room; see examples/site-penalties.ts for one illustrative way to
 * allow for that.
 */

import { positive, nonNegative, inRange, oneOf } from "./validate.ts";
import { round6 } from "./area.ts";

export type Layout = "straight" | "offsetBrick" | "diagonal" | "herringbone" | "chevron";

/** Shipped BudiBuilder constants: layout waste, percentage of net area. */
export const LAYOUT_WASTE_PCT: Record<Layout, number> = {
  straight: 10,
  offsetBrick: 12,
  diagonal: 15,
  herringbone: 18,
  chevron: 18,
};

/** Library input limit, not a shipped constant: past it, re-measure rather than over-order. */
export const MAX_WASTE_PCT = 30;

export interface WasteResult {
  /** Layout waste, percentage of net area. */
  wastePct: number;
  /** 1 + wastePct/100, ready to multiply a net area by. */
  multiplier: number;
}

export function wasteFor(layout: Layout): WasteResult {
  oneOf("layout", layout, LAYOUT_WASTE_PCT);
  const wastePct = LAYOUT_WASTE_PCT[layout];
  return { wastePct, multiplier: round6(1 + wastePct / 100) };
}

export interface OrderAreas {
  /** Net area to be covered, m squared. */
  netAreaM2: number;
  /** Net area plus waste, m squared. */
  tilesAreaM2: number;
  /** Tiles area plus spare stock, m squared. This is what gets ordered. */
  orderAreaM2: number;
}

/**
 * Spare stock ("attic stock") multiplies on top of waste rather than adding to
 * it: the spare boxes are a percentage of what goes down, waste included.
 */
export function orderAreas(netAreaM2: number, wastePct: number, atticPct = 0): OrderAreas {
  positive("netAreaM2", netAreaM2);
  inRange("wastePct", wastePct, 0, MAX_WASTE_PCT);
  inRange("atticPct", atticPct, 0, 100);

  const tilesAreaM2 = round6(netAreaM2 * (1 + wastePct / 100));
  return {
    netAreaM2,
    tilesAreaM2,
    orderAreaM2: round6(tilesAreaM2 * (1 + atticPct / 100)),
  };
}

export interface ChevronBoxes {
  /** Total cartons, rounded up to an even number. */
  boxes: number;
  /** Cartons of each hand; left and right counts are equal. */
  boxesPerHand: number;
}

/**
 * Chevron tiles are cut as left and right hands and are sold as separate
 * cartons. An odd carton count leaves one hand short, so the total is rounded
 * up to an even number and split in half.
 */
export function chevronBoxes(boxes: number): ChevronBoxes {
  positive("boxes", boxes);
  if (!Number.isInteger(boxes)) {
    throw new Error(`boxes must be a whole number, got ${boxes}`);
  }
  const perHand = Math.ceil(boxes / 2);
  return { boxes: perHand * 2, boxesPerHand: perHand };
}

/** Spare-stock percentage is validated here too, for callers that only need it. */
export function atticAreaM2(tilesAreaM2: number, atticPct: number): number {
  positive("tilesAreaM2", tilesAreaM2);
  nonNegative("atticPct", atticPct);
  return round6(tilesAreaM2 * (atticPct / 100));
}
