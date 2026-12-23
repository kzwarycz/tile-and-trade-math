/**
 * Tile area arithmetic.
 *
 * Three sizes matter on site and they are not the same number:
 *
 * - nominal size: the size printed on the carton (600 x 300).
 * - calibrated size: the measured size of the tiles in the carton. Pressed
 *   ceramic shrinks unevenly, so a "600" tile is often 597-599 mm.
 * - work size: the size one tile occupies in the finished floor, that is the
 *   actual tile size plus one joint width. Work size is what divides into the
 *   room, so it is what tile counts must be based on.
 *
 * Dimensions are read in millimetres and rounded to 0.1 mm, then all products
 * are taken over integers (units of 0.01 mm squared) so repeated multiplication
 * does not accumulate binary floating point error.
 */

import { positive, nonNegative } from "./validate.ts";

/** Shipped BudiBuilder constant: square feet in one square metre. */
export const SQ_FT_PER_M2 = 10.76391;

const MM2_PER_M2 = 1_000_000;
/** Internal dimensions are tenths of a millimetre. */
const TENTHS_PER_MM = 10;

function toTenths(name: string, mm: number): number {
  return Math.round(positive(name, mm) * TENTHS_PER_MM);
}

export interface TileSize {
  /** Tile length in mm (nominal or measured). */
  lengthMm: number;
  /** Tile width in mm (nominal or measured). */
  widthMm: number;
}

export interface WorkSize {
  /** Tile length plus one joint, mm. */
  lengthMm: number;
  /** Tile width plus one joint, mm. */
  widthMm: number;
  /** Area of one work-size unit, m squared. */
  areaM2: number;
}

/**
 * Work size of a tile: the tile plus one joint on each axis.
 * `jointMm` of 0 is legal and means a butt-jointed (rectified, dry) layout.
 */
export function workSize(tile: TileSize, jointMm: number): WorkSize {
  const joint = Math.round(nonNegative("jointMm", jointMm) * TENTHS_PER_MM);
  const l = toTenths("lengthMm", tile.lengthMm) + joint;
  const w = toTenths("widthMm", tile.widthMm) + joint;
  // l * w is an integer count of hundredths of a square millimetre.
  return {
    lengthMm: l / TENTHS_PER_MM,
    widthMm: w / TENTHS_PER_MM,
    areaM2: (l * w) / (TENTHS_PER_MM * TENTHS_PER_MM) / MM2_PER_M2,
  };
}

/** Face area of one tile, ignoring joints, m squared. */
export function tileFaceAreaM2(tile: TileSize): number {
  const l = toTenths("lengthMm", tile.lengthMm);
  const w = toTenths("widthMm", tile.widthMm);
  return (l * w) / (TENTHS_PER_MM * TENTHS_PER_MM) / MM2_PER_M2;
}

/**
 * Tiles needed to cover an area, counted on work size and rounded up.
 * Pass the calibrated size when it is known; pass the nominal size otherwise.
 */
export function tilesForArea(areaM2: number, tile: TileSize, jointMm: number): number {
  positive("areaM2", areaM2);
  return Math.ceil(areaM2 / workSize(tile, jointMm).areaM2);
}

/** Cartons needed to cover an area, rounded up. */
export function boxesForArea(areaM2: number, boxCoverageM2: number): number {
  positive("areaM2", areaM2);
  positive("boxCoverageM2", boxCoverageM2);
  return Math.ceil(round6(areaM2 / boxCoverageM2));
}

export function m2ToSqFt(m2: number): number {
  return nonNegative("m2", m2) * SQ_FT_PER_M2;
}

export function sqFtToM2(sqFt: number): number {
  return nonNegative("sqFt", sqFt) / SQ_FT_PER_M2;
}

/**
 * Round to 6 decimals before a ceiling, so that a quotient which is exact in
 * decimal (22.4 / 1.08 * 1.08) does not land one ulp above an integer and cost
 * the customer a whole extra carton.
 */
export function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
