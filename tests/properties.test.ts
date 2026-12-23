import { describe, expect, test } from "bun:test";
import {
  InvalidInputError,
  LAYOUT_WASTE_PCT,
  SQ_FT_PER_M2,
  boxesForArea,
  checkRunningBondOffset,
  chevronBoxes,
  gapOnCost,
  groutBags,
  groutKgPerM2,
  m2ToSqFt,
  marginToMarkup,
  markupToMargin,
  maxRunningBondOffset,
  orderAreas,
  priceFromMargin,
  priceFromMarkup,
  sqFtToM2,
  thinsetBags,
  thinsetForArea,
  tileFaceAreaM2,
  tilesForArea,
  wasteFor,
  workSize,
  type Layout,
} from "../src/index.ts";

const tile = { lengthMm: 600, widthMm: 300 };

describe("area", () => {
  test("work size adds one joint on each axis", () => {
    const ws = workSize(tile, 3);
    expect(ws.lengthMm).toBe(603);
    expect(ws.widthMm).toBe(303);
    expect(ws.areaM2).toBe(0.182709);
  });

  test("work size area exceeds face area whenever there is a joint", () => {
    expect(workSize(tile, 3).areaM2).toBeGreaterThan(tileFaceAreaM2(tile));
    expect(workSize(tile, 0).areaM2).toBe(tileFaceAreaM2(tile));
  });

  test("tile count is monotonic in area and never decreases", () => {
    let previous = 0;
    for (let area = 1; area <= 200; area += 1) {
      const count = tilesForArea(area, tile, 3);
      expect(count).toBeGreaterThanOrEqual(previous);
      previous = count;
    }
  });

  test("tile count is monotonic in tile size, decreasing", () => {
    const small = tilesForArea(20, { lengthMm: 300, widthMm: 300 }, 3);
    const large = tilesForArea(20, { lengthMm: 600, widthMm: 600 }, 3);
    expect(large).toBeLessThan(small);
  });

  test("square feet round trip inside tolerance", () => {
    for (const m2 of [0, 0.5, 1, 20, 97.37, 1000]) {
      expect(sqFtToM2(m2ToSqFt(m2))).toBeCloseTo(m2, 9);
    }
    expect(m2ToSqFt(1)).toBe(SQ_FT_PER_M2);
  });

  test("box count rounds up and does not drift on exact quotients", () => {
    expect(boxesForArea(22.4, 1.08)).toBe(21);
    expect(boxesForArea(21.6, 1.08)).toBe(20);
    expect(boxesForArea(1.08, 1.08)).toBe(1);
  });

  test("rejects zero, negative and non-finite dimensions", () => {
    expect(() => workSize({ lengthMm: 0, widthMm: 300 }, 3)).toThrow(InvalidInputError);
    expect(() => workSize({ lengthMm: -600, widthMm: 300 }, 3)).toThrow(InvalidInputError);
    expect(() => workSize(tile, Number.NaN)).toThrow(InvalidInputError);
    expect(() => workSize(tile, -1)).toThrow(InvalidInputError);
    expect(() => tilesForArea(0, tile, 3)).toThrow(InvalidInputError);
    expect(() => boxesForArea(20, 0)).toThrow(InvalidInputError);
    expect(() => m2ToSqFt(Number.POSITIVE_INFINITY)).toThrow(InvalidInputError);
  });
});

describe("waste", () => {
  test("layout factors are ordered straight < offsetBrick < diagonal <= herringbone = chevron", () => {
    const order: Layout[] = ["straight", "offsetBrick", "diagonal", "herringbone"];
    for (let i = 1; i < order.length; i += 1) {
      expect(LAYOUT_WASTE_PCT[order[i]!]).toBeGreaterThan(LAYOUT_WASTE_PCT[order[i - 1]!]);
    }
    expect(LAYOUT_WASTE_PCT.chevron).toBe(LAYOUT_WASTE_PCT.herringbone);
  });

  test("spare stock multiplies on top of waste", () => {
    const a = orderAreas(20, 10, 10);
    expect(a.tilesAreaM2).toBe(22);
    expect(a.orderAreaM2).toBe(24.2);
    expect(orderAreas(20, 10, 0).orderAreaM2).toBe(a.tilesAreaM2);
  });

  test("order area is monotonic in spare stock", () => {
    let previous = 0;
    for (const attic of [0, 5, 10, 25, 100]) {
      const next = orderAreas(20, 12, attic).orderAreaM2;
      expect(next).toBeGreaterThan(previous);
      previous = next;
    }
  });

  test("chevron box counts are always even and split evenly", () => {
    for (let boxes = 1; boxes <= 50; boxes += 1) {
      const split = chevronBoxes(boxes);
      expect(split.boxes % 2).toBe(0);
      expect(split.boxesPerHand * 2).toBe(split.boxes);
      expect(split.boxes).toBeGreaterThanOrEqual(boxes);
      expect(split.boxes - boxes).toBeLessThanOrEqual(1);
    }
  });

  test("rejects unknown layouts and bad areas", () => {
    expect(() => wasteFor("basketweave" as Layout)).toThrow(InvalidInputError);
    expect(() => orderAreas(-20, 10)).toThrow(InvalidInputError);
    expect(() => orderAreas(20, 40)).toThrow(InvalidInputError);
    expect(() => orderAreas(20, 10, -5)).toThrow(InvalidInputError);
    expect(() => chevronBoxes(2.5)).toThrow();
  });
});

describe("lippage", () => {
  test("tiles of 380 mm and longer are held to 33 percent", () => {
    const limit = maxRunningBondOffset(600);
    expect(limit.maxOffsetPct).toBe(33);
    expect(limit.maxOffsetMm).toBe(198);
    expect(limit.halfBondPermitted).toBe(false);
    expect(limit.reason).toContain("380");
    expect(maxRunningBondOffset(380).maxOffsetPct).toBe(33);
  });

  test("tiles under 380 mm may run a half bond", () => {
    expect(maxRunningBondOffset(379).maxOffsetPct).toBe(50);
    expect(maxRunningBondOffset(300).maxOffsetMm).toBe(150);
    expect(maxRunningBondOffset(379.9).halfBondPermitted).toBe(true);
  });

  test("a half bond on a long tile fails the check with a reason", () => {
    const check = checkRunningBondOffset(600, 50);
    expect(check.ok).toBe(false);
    expect(check.reason).toContain("exceeds");
    expect(checkRunningBondOffset(600, 33).ok).toBe(true);
    expect(checkRunningBondOffset(300, 50).ok).toBe(true);
  });

  test("rejects bad tile lengths and offsets", () => {
    expect(() => maxRunningBondOffset(0)).toThrow(InvalidInputError);
    expect(() => checkRunningBondOffset(600, 60)).toThrow(InvalidInputError);
    expect(() => checkRunningBondOffset(600, -1)).toThrow(InvalidInputError);
  });
});

describe("grout", () => {
  test("consumption is symmetric in length and width", () => {
    const a = groutKgPerM2({ tile: { lengthMm: 600, widthMm: 300 }, jointMm: 3, depthMm: 8, type: "cementitious" });
    const b = groutKgPerM2({ tile: { lengthMm: 300, widthMm: 600 }, jointMm: 3, depthMm: 8, type: "cementitious" });
    expect(a).toBe(b);
  });

  test("epoxy is lighter than cementitious in the same joint", () => {
    const base = { tile, jointMm: 3, depthMm: 8 } as const;
    expect(groutKgPerM2({ ...base, type: "epoxy" })).toBeLessThan(
      groutKgPerM2({ ...base, type: "cementitious" }),
    );
  });

  test("consumption rises with joint width and falls with tile size", () => {
    const base = { tile, depthMm: 8, type: "cementitious" } as const;
    expect(groutKgPerM2({ ...base, jointMm: 5 })).toBeGreaterThan(
      groutKgPerM2({ ...base, jointMm: 3 }),
    );
    expect(
      groutKgPerM2({ tile: { lengthMm: 1200, widthMm: 600 }, jointMm: 3, depthMm: 8, type: "cementitious" }),
    ).toBeLessThan(groutKgPerM2({ ...base, jointMm: 3 }));
  });

  test("bag counts round up", () => {
    expect(groutBags(4.32, 5)).toBe(1);
    expect(groutBags(21.6, 5)).toBe(5);
    expect(groutBags(25, 5)).toBe(5);
  });

  test("rejects zero joints, zero depth and unknown grout types", () => {
    expect(() => groutKgPerM2({ tile, jointMm: 0, depthMm: 8, type: "cementitious" })).toThrow(InvalidInputError);
    expect(() => groutKgPerM2({ tile, jointMm: 3, depthMm: 0, type: "cementitious" })).toThrow(InvalidInputError);
    expect(() => groutKgPerM2({ tile, jointMm: 3, depthMm: 8, type: "resin" as never })).toThrow(InvalidInputError);
    expect(() => groutBags(4.32, 0)).toThrow(InvalidInputError);
  });
});

describe("thinset", () => {
  test("consumption rises with notch size", () => {
    const notches = [4, 6, 8, 10, 12] as const;
    for (let i = 1; i < notches.length; i += 1) {
      expect(thinsetForArea(1, notches[i]!).kgPerM2).toBeGreaterThan(
        thinsetForArea(1, notches[i - 1]!).kgPerM2,
      );
    }
  });

  test("total is linear in area", () => {
    expect(thinsetForArea(20, 10).totalKg).toBe(80);
    expect(thinsetForArea(40, 10).totalKg).toBe(160);
  });

  test("bag counts round up", () => {
    expect(thinsetBags(80, 20)).toBe(4);
    expect(thinsetBags(81, 20)).toBe(5);
  });

  test("rejects unlisted notch sizes and bad areas", () => {
    expect(() => thinsetForArea(20, 5 as never)).toThrow(InvalidInputError);
    expect(() => thinsetForArea(0, 10)).toThrow(InvalidInputError);
    expect(() => thinsetBags(80, -1)).toThrow(InvalidInputError);
  });
});

describe("profit", () => {
  test("margin and markup round trip", () => {
    for (const markup of [5, 20, 25, 50, 100, 300]) {
      expect(marginToMarkup(markupToMargin(markup))).toBeCloseTo(markup, 4);
    }
  });

  test("margin is always below the markup it came from", () => {
    for (const markup of [1, 10, 20, 50, 100]) {
      expect(markupToMargin(markup)).toBeLessThan(markup);
    }
  });

  test("pricing by margin is never cheaper than pricing by the same number as markup", () => {
    expect(priceFromMarkup(1000, 20)).toBe(1200);
    expect(priceFromMargin(1000, 20)).toBe(1250);
    expect(gapOnCost(1000, 20)).toBe(50);
  });

  test("rejects impossible margins and bad costs", () => {
    expect(() => marginToMarkup(100)).toThrow(InvalidInputError);
    expect(() => marginToMarkup(-1)).toThrow(InvalidInputError);
    expect(() => markupToMargin(Number.NaN)).toThrow(InvalidInputError);
    expect(() => priceFromMargin(0, 20)).toThrow(InvalidInputError);
    expect(() => gapOnCost(-1000, 20)).toThrow(InvalidInputError);
  });
});
