/**
 * Running-bond offset guardrail.
 *
 * A pressed tile is not flat: it has a slight crown along its length. In a
 * running bond the centre of one tile meets the end of its neighbour, so the
 * crown shows up as lippage at the joint, and the longer the tile the worse it
 * gets. The rule is to keep the offset at or below 33 percent when the longest
 * tile side is 380 mm (15 in) or more, and to allow a full 50 percent bond only
 * on shorter tiles.
 */

import { positive, inRange } from "./validate.ts";

/** Shipped BudiBuilder constant: maximum offset on long tiles, percentage of tile length. */
export const MAX_OFFSET_PCT = 33;
/** Shipped BudiBuilder constant: from this longest side up, a 50 percent bond is not permitted. */
export const LONG_TILE_MIN_LENGTH_MM = 380;

export interface OffsetLimit {
  /** Largest permitted offset, percentage of tile length. */
  maxOffsetPct: number;
  /** The same limit in millimetres. */
  maxOffsetMm: number;
  /** Whether a full 50 percent bond is permitted on this tile. */
  halfBondPermitted: boolean;
  /** Plain-language reason, for showing next to the figure. */
  reason: string;
}

/** `tileLengthMm` is the longest side of the tile. */
export function maxRunningBondOffset(tileLengthMm: number): OffsetLimit {
  positive("tileLengthMm", tileLengthMm);
  const halfBondPermitted = tileLengthMm < LONG_TILE_MIN_LENGTH_MM;
  const maxOffsetPct = halfBondPermitted ? 50 : MAX_OFFSET_PCT;

  return {
    maxOffsetPct,
    maxOffsetMm: (tileLengthMm * maxOffsetPct) / 100,
    halfBondPermitted,
    reason: halfBondPermitted
      ? `Tile length ${tileLengthMm} mm is under ${LONG_TILE_MIN_LENGTH_MM} mm, so a 50% running bond is permitted.`
      : `Tile length ${tileLengthMm} mm is at or above ${LONG_TILE_MIN_LENGTH_MM} mm, so the offset is limited to ${MAX_OFFSET_PCT}% to control lippage.`,
  };
}

export interface OffsetCheck extends OffsetLimit {
  /** The offset that was asked for. */
  requestedPct: number;
  /** False when the requested offset exceeds the limit. */
  ok: boolean;
}

/** Check a proposed offset against the guardrail. */
export function checkRunningBondOffset(tileLengthMm: number, offsetPct: number): OffsetCheck {
  inRange("offsetPct", offsetPct, 0, 50);
  const limit = maxRunningBondOffset(tileLengthMm);
  const ok = offsetPct <= limit.maxOffsetPct;

  return {
    ...limit,
    requestedPct: offsetPct,
    ok,
    reason: ok
      ? limit.reason
      : `Requested ${offsetPct}% offset exceeds the ${limit.maxOffsetPct}% limit for a ${tileLengthMm} mm tile; lippage at the joints is likely.`,
  };
}
