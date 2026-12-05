import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clampScore,
  metersFromHeight,
  PX_PER_METER,
  sanitizeDisplayName,
  scoreBreakdown,
  styleBonus,
} from "./score.ts";

describe("Hopster scoring", () => {
  it("converts height pixels to metres", () => {
    assert.equal(metersFromHeight(120), 10);
    assert.equal(metersFromHeight(0), 0);
    assert.equal(metersFromHeight(-40), 0);
  });

  it("adds style for wall-kicks, gust combos and firefly flight", () => {
    assert.equal(styleBonus({ wallKicks: 5, gustCombos: 2, usedFirefly: true }), 5 * 40 + 50 + 15);
  });

  it("totals height plus style", () => {
    const result = scoreBreakdown({
      maxHeightPx: 12 * PX_PER_METER,
      wallKicks: 1,
      gustCombos: 1,
      usedFirefly: false,
      survivedVine: true,
      hops: 3,
    });
    assert.equal(result.meters, 12);
    assert.equal(result.style, 65);
    assert.equal(result.total, 77);
  });

  it("clamps and sanitizes public score payloads", () => {
    assert.equal(clampScore(12.9), 12);
    assert.equal(clampScore(-3), 0);
    assert.equal(sanitizeDisplayName("  Pip <boss> "), "Pip boss");
    assert.equal(sanitizeDisplayName(""), "Gast");
  });
});
