# tile-and-trade-math

Reference implementations of the arithmetic behind a tiling quote: how much
tile to order for a given layout, how much grout and adhesive that tile
consumes, where a running bond stops being safe, and what a markup percentage
actually does to a margin.

TypeScript, Bun, no runtime dependencies.

## Shipped constants

These are the values the BudiBuilder tile calculator ships with. They were
checked against its live output on 2026-12-23:

| Constant | Value |
| --- | --- |
| Layout waste | straight 10%, offset brick 12%, diagonal 15%, herringbone 18%, chevron 18% |
| Grout density | cementitious 1.8, epoxy 1.6 g/cm³ |
| Running-bond offset | at most 33% when the longest side is 380 mm or more, otherwise 50% |
| Adhesive by notch | 4 mm 1.8, 6 mm 2.5, 8 mm 3.2, 10 mm 4.0, 12 mm 5.0 kg/m² |

They are planning values, not a standard. Anything in `examples/` is
illustrative and is not a shipped constant.

## Install

```sh
bun add github:kzwarycz/tile-and-trade-math
```

## Scope

Seven modules, each a set of plain functions:

| Module        | Contents                                                              |
| ------------- | --------------------------------------------------------------------- |
| `area.ts`     | Nominal, calibrated and work-size area; tile and carton counts; square metre to square foot conversion |
| `waste.ts`    | Layout waste factors, spare stock, chevron carton parity |
| `lippage.ts`  | Running-bond offset limits                                             |
| `grout.ts`    | Grout consumption and bag counts                                       |
| `thinset.ts`  | Adhesive consumption by trowel notch and bag counts                    |
| `profit.ts`   | Margin and markup conversion, profit gap                               |
| `validate.ts` | Input checks used by every exported function                           |

Every exported function validates its arguments and throws `InvalidInputError`
on a non-finite, negative, zero-where-impossible or out-of-range value. The
library is written to sit behind a form, so this is a trust boundary and the
checks are not optional.

## Area

Three sizes are distinguished, because they are not the same number:

- **Nominal size** is what the carton says: 600 x 300.
- **Calibrated size** is what the tiles in the carton measure. Pressed ceramic
  shrinks unevenly in the kiln, so a nominal 600 is commonly 597 to 599 mm.
- **Work size** is the tile plus one joint, which is the module that actually
  divides into the room, and so the figure tile counts are taken on.

Dimensions are read in millimetres, rounded to 0.1 mm and multiplied as
integers internally, so repeated arithmetic does not accumulate floating point
error.

```ts
import { workSize, tilesForArea, m2ToSqFt } from "tile-and-trade-math";

workSize({ lengthMm: 600, widthMm: 300 }, 3);
// { lengthMm: 603, widthMm: 303, areaM2: 0.182709 }

tilesForArea(20, { lengthMm: 597, widthMm: 298 }, 3); // calibrated size
m2ToSqFt(1); // 10.76391
```

`1 m² = 10.76391 sq ft`.

## Waste

Layout waste covers the cuts the pattern forces. It is a percentage of the net
area:

| Layout        | Waste |
| ------------- | ----- |
| `straight`    | 10%   |
| `offsetBrick` | 12%   |
| `diagonal`    | 15%   |
| `herringbone` | 18%   |
| `chevron`     | 18%   |

These factors cover the pattern only, not the room.
[`examples/site-penalties.ts`](examples/site-penalties.ts) shows one way to add
site conditions on top; its penalty values are illustrative, not shipped
constants.

Spare stock, sometimes called attic stock, multiplies on top of waste rather
than adding to it, because the spare cartons are a percentage of what goes
down:

```
orderArea = netArea * (1 + waste) * (1 + attic)
```

Grout and adhesive are consumed over the **net** area, not the order area.
Offcuts in a skip do not take grout.

Chevron tiles are cut as left and right hands and shipped as separate cartons,
so an odd total leaves one hand short. `chevronBoxes` rounds the total up to an
even number and splits it in half.

## Lippage

A pressed tile has a slight crown along its length. In a running bond the
centre of one tile meets the end of its neighbour, so that crown appears as
lippage at the joint, and the effect grows with tile length. The offset is
limited to 33 percent when the longest tile side is 380 mm (15 in) or more; a
full 50 percent bond is permitted only on shorter tiles.

```ts
maxRunningBondOffset(600);
// { maxOffsetPct: 33, maxOffsetMm: 198, halfBondPermitted: false, reason: "..." }

checkRunningBondOffset(600, 50).ok; // false
checkRunningBondOffset(300, 50).ok; // true
```

## Grout

```
kg/m² = ((L + W) / (L * W)) * joint * depth * density
```

with `L`, `W`, `joint` and `depth` in millimetres and `density` in g/cm³. The
millimetre and gram units cancel, so the result is kilograms per square metre
directly. Depth is the depth the grout fills: tile thickness for a fully filled
joint, less where the joint is raked.

| Grout           | Density  |
| --------------- | -------- |
| `cementitious`  | 1.8      |
| `epoxy`         | 1.6      |

## Thinset

Coverage is set by the trowel notch, not by the tile, because the notch meters
the bed depth. Figures are dry powder weight per square metre of net area, for
a single-trowelled bed on a flat substrate; back-buttering, rendered walls and
floors needing levelling all use more and are not modelled.

| Notch | kg/m² |
| ----- | ----- |
| 4 mm  | 1.8   |
| 6 mm  | 2.5   |
| 8 mm  | 3.2   |
| 10 mm | 4.0   |
| 12 mm | 5.0   |

## Profit

Markup is profit as a percentage of cost; margin is profit as a percentage of
price.

```
margin = markup / (100 + markup) * 100
markup = margin / (100 - margin) * 100
```

`profitGap` exists because the two are routinely confused. A trade that adds 20
percent to cost believing it has a 20 percent margin is running at 16.67
percent, 3.33 points short:

| Applied markup | Actual margin | Gap (points) | Markup needed for that margin |
| -------------- | ------------- | ------------ | ----------------------------- |
| 20%            | 16.67%        | 3.33         | 25%                           |
| 25%            | 20.00%        | 5.00         | 33.33%                        |
| 50%            | 33.33%        | 16.67        | 100%                          |

On a 1,000 cost, a 20 percent margin needs a price of 1,250, not 1,200.
`gapOnCost(1000, 20)` returns 50.

## Worked examples

Tile 600 x 300 mm, 3 mm joint, 8 mm grout depth, 1.08 m² per carton.

| Net area | Layout        | Grout         | Notch | Spare | Waste | Tiles area | Order area | Cartons        | Grout  | Adhesive |
| -------- | ------------- | ------------- | ----- | ----- | ----- | ---------- | ---------- | -------------- | ------ | -------- |
| 20 m²    | `offsetBrick` | cementitious  | 10 mm | 0%    | 12%   | 22.4 m²    | 22.4 m²    | 21             | 4.3 kg | 80 kg    |
| 20 m²    | `chevron`     | epoxy         | 10 mm | 0%    | 18%   | 23.6 m²    | 23.6 m²    | 22 (11 a hand) | 3.8 kg | 80 kg    |
| 20 m²    | `straight`    | cementitious  | 4 mm  | 10%   | 10%   | 22.0 m²    | 24.2 m²    | 23             | 4.3 kg | 36 kg    |
| 100 m²   | `straight`    | cementitious  | 8 mm  | 0%    | 10%   | 110.0 m²   | 110.0 m²   | 102            | 21.6 kg| 320 kg   |

Grout figures are the displayed one-decimal values; the unrounded totals are
4.32, 3.84, 4.32 and 21.6 kg.

```ts
import {
  wasteFor, orderAreas, boxesForArea, groutForArea, thinsetForArea,
} from "tile-and-trade-math";

const tile = { lengthMm: 600, widthMm: 300 };
const waste = wasteFor("offsetBrick");            // 12
const areas = orderAreas(20, waste.wastePct);     // tilesAreaM2 22.4
const boxes = boxesForArea(areas.orderAreaM2, 1.08); // 21

groutForArea(20, { tile, jointMm: 3, depthMm: 8, type: "cementitious" });
// { kgPerM2: 0.216, totalKg: 4.32, displayKg: 4.3 }

thinsetForArea(20, 10);
// { notchMm: 10, kgPerM2: 4, totalKg: 80, displayKg: 80 }
```

## Tests

```sh
bun test
```

The worked examples above live in `fixtures/golden-cases.json` and
`fixtures/profit-cases.json`; the tests read the fixtures, so the expected
numbers are data rather than assertions buried in code.

## License

MIT

Reference trade math used in BudiBuilder (https://budibuilder.com).
