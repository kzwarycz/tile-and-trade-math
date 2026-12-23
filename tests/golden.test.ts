import { describe, expect, test } from "bun:test";
import golden from "../fixtures/golden-cases.json" with { type: "json" };
import profitCases from "../fixtures/profit-cases.json" with { type: "json" };
import {
  boxesForArea,
  chevronBoxes,
  groutForArea,
  orderAreas,
  profitGap,
  thinsetForArea,
  wasteFor,
  type GroutType,
  type Layout,
  type NotchMm,
} from "../src/index.ts";

describe("golden tile cases", () => {
  for (const c of golden.cases) {
    test(c.name, () => {
      const i = c.input;
      const e = c.expect as {
        wastePct: number;
        tilesAreaM2: number;
        orderAreaM2: number;
        boxes?: number;
        boxesPerHand?: number;
        groutTotalKg: number;
        groutDisplayKg: number;
        adhesiveTotalKg: number;
      };

      const waste = wasteFor(i.layout as Layout);
      expect(waste.wastePct).toBe(e.wastePct);

      const areas = orderAreas(i.netAreaM2, waste.wastePct, i.atticPct);
      expect(areas.tilesAreaM2).toBe(e.tilesAreaM2);
      expect(areas.orderAreaM2).toBe(e.orderAreaM2);

      if (e.boxes !== undefined) {
        const boxes = boxesForArea(areas.orderAreaM2, i.boxCoverageM2);
        if (i.layout === "chevron") {
          const split = chevronBoxes(boxes);
          // A chevron fixture row without boxesPerHand is a broken fixture,
          // not a passing case.
          if (e.boxesPerHand === undefined) throw new Error("fixture missing boxesPerHand");
          expect(split.boxes).toBe(e.boxes);
          expect(split.boxesPerHand).toBe(e.boxesPerHand);
        } else {
          expect(boxes).toBe(e.boxes);
        }
      }

      const grout = groutForArea(i.netAreaM2, {
        tile: i.tile,
        jointMm: i.jointMm,
        depthMm: i.groutDepthMm,
        type: i.groutType as GroutType,
      });
      expect(grout.totalKg).toBe(e.groutTotalKg);
      expect(grout.displayKg).toBe(e.groutDisplayKg);

      const adhesive = thinsetForArea(i.netAreaM2, i.notchMm as NotchMm);
      expect(adhesive.totalKg).toBe(e.adhesiveTotalKg);
    });
  }
});

describe("golden profit cases", () => {
  for (const c of profitCases.cases) {
    test(`${c.markupPct}% markup`, () => {
      const gap = profitGap(c.markupPct);
      expect(gap.actualMarginPct).toBe(c.actualMarginPct);
      expect(gap.gapPct).toBe(c.gapPct);
      expect(gap.requiredMarkupPct).toBe(c.requiredMarkupPct);
      expect(gap.alert).toBe(c.alert);
    });
  }
});
