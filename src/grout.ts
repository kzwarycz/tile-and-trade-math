/**
 * Grout consumption.
 *
 *   kg/m2 = ((L + W) / (L * W)) * joint * depth * density
 *
 * with L, W, joint and depth in millimetres and density in g/cm3. The
 * millimetre and gram units cancel so the result is kilograms per square metre
 * directly; this is the form the trade tables are written in.
 *
 * Joint depth is the depth the grout actually fills, which is the tile
 * thickness for a fully filled joint and less where the joint is raked.
 *
 * Grout is consumed over the net tile area, not the waste-inflated order area:
 * offcuts in a skip do not take grout.
 */

import { positive, oneOf } from "./validate.ts";
import { round6 } from "./area.ts";
import type { TileSize } from "./area.ts";

export type GroutType = "cementitious" | "epoxy";

/** Shipped BudiBuilder constants: grout density, g/cm3. */
export const GROUT_DENSITY: Record<GroutType, number> = {
  cementitious: 1.8,
  epoxy: 1.6,
};

export interface GroutInput {
  tile: TileSize;
  /** Joint width, mm. */
  jointMm: number;
  /** Joint depth, mm. */
  depthMm: number;
  type: GroutType;
}

export interface GroutResult {
  kgPerM2: number;
  /** Total over the net tile area. */
  totalKg: number;
  /** Total rounded to one decimal, as shown to the user. */
  displayKg: number;
}

export function groutKgPerM2(input: GroutInput): number {
  const l = positive("tile.lengthMm", input.tile.lengthMm);
  const w = positive("tile.widthMm", input.tile.widthMm);
  const joint = positive("jointMm", input.jointMm);
  const depth = positive("depthMm", input.depthMm);
  oneOf("type", input.type, GROUT_DENSITY);

  return round6(((l + w) / (l * w)) * joint * depth * GROUT_DENSITY[input.type]);
}

/** Grout for a job. `netAreaM2` is the area actually tiled. */
export function groutForArea(netAreaM2: number, input: GroutInput): GroutResult {
  positive("netAreaM2", netAreaM2);
  const kgPerM2 = groutKgPerM2(input);
  const totalKg = round6(kgPerM2 * netAreaM2);

  return { kgPerM2, totalKg, displayKg: Math.round(totalKg * 10) / 10 };
}

/** Bags to buy, from the bag weight on the sack. */
export function groutBags(totalKg: number, bagKg: number): number {
  positive("totalKg", totalKg);
  positive("bagKg", bagKg);
  return Math.ceil(round6(totalKg / bagKg));
}
