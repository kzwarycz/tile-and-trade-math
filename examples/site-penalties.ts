/**
 * ILLUSTRATIVE ONLY. These site penalties are made-up example values. They are
 * not shipped BudiBuilder constants, not measured and not from a standard.
 * Replace them with figures from your own jobs.
 *
 * Run: bun examples/site-penalties.ts
 */

import { orderAreas, wasteFor } from "../src/index.ts";

const EXAMPLE_PENALTY_POINTS = { outOfSquare: 3, smallRoom: 2 };

const { wastePct } = wasteFor("offsetBrick"); // 12, shipped
const withSite = wastePct + EXAMPLE_PENALTY_POINTS.outOfSquare + EXAMPLE_PENALTY_POINTS.smallRoom;

console.log(`Layout only: ${orderAreas(20, wastePct).orderAreaM2} m2`);
console.log(`With example site penalties (${withSite}%): ${orderAreas(20, withSite).orderAreaM2} m2`);
