/**
 * Thinset / adhesive consumption by trowel notch.
 *
 * Coverage is set by the notch size, not by the tile: the notch meters the bed
 * depth. The figures below are dry powder weight per square metre and assume a
 * single-trowelled bed on a flat substrate. Back-buttering, a rendered wall or
 * a floor that needs levelling all use more, and are not modelled here.
 *
 * Like grout, adhesive is consumed over the net tile area.
 */

import { positive, oneOf } from "./validate.ts";
import { round6 } from "./area.ts";

export type NotchMm = 4 | 6 | 8 | 10 | 12;

/** Shipped BudiBuilder constants: adhesive consumption, kg/m2 of net area. */
export const THINSET_KG_PER_M2: Record<NotchMm, number> = {
  4: 1.8,
  6: 2.5,
  8: 3.2,
  10: 4.0,
  12: 5.0,
};

export interface ThinsetResult {
  notchMm: NotchMm;
  kgPerM2: number;
  totalKg: number;
  displayKg: number;
}

export function thinsetKgPerM2(notchMm: NotchMm): number {
  oneOf("notchMm", String(notchMm), THINSET_KG_PER_M2);
  return THINSET_KG_PER_M2[notchMm];
}

/** Adhesive for a job. `netAreaM2` is the area actually tiled. */
export function thinsetForArea(netAreaM2: number, notchMm: NotchMm): ThinsetResult {
  positive("netAreaM2", netAreaM2);
  const kgPerM2 = thinsetKgPerM2(notchMm);
  const totalKg = round6(kgPerM2 * netAreaM2);

  return { notchMm, kgPerM2, totalKg, displayKg: Math.round(totalKg * 10) / 10 };
}

/** Bags to buy, from the bag weight on the sack. */
export function thinsetBags(totalKg: number, bagKg: number): number {
  positive("totalKg", totalKg);
  positive("bagKg", bagKg);
  return Math.ceil(round6(totalKg / bagKg));
}
