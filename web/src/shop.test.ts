import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buyUpgrade, emptyUpgrades, hopJump, MAX_UPGRADE, upgradeCost } from "./shop.ts";

describe("Hopster shop", () => {
  it("prices rise with level and stop at the cap", () => {
    const first = upgradeCost("mooszug", 0);
    const second = upgradeCost("mooszug", 1);
    assert.ok(first && second && second > first);
    assert.equal(upgradeCost("mooszug", MAX_UPGRADE), null);
  });

  it("spends coins and refuses a purchase that would go negative", () => {
    const poor = buyUpgrade(5, emptyUpgrades(), "jar");
    assert.equal(poor.ok, false);
    assert.equal(poor.coins, 5);
    assert.equal(poor.upgrades.jar, 0);

    const cost = upgradeCost("gust", 0);
    assert.ok(cost);
    const ok = buyUpgrade(cost + 3, emptyUpgrades(), "gust");
    assert.equal(ok.ok, true);
    assert.equal(ok.coins, 3);
    assert.equal(ok.upgrades.gust, 1);
  });

  it("hop upgrade increases jump impulse", () => {
    const base = hopJump(0);
    const boosted = hopJump(3);
    assert.ok(boosted < base);
    assert.equal(emptyUpgrades().hop, 0);
    const cost = upgradeCost("hop", 0);
    assert.ok(cost);
    const bought = buyUpgrade(cost, emptyUpgrades(), "hop");
    assert.equal(bought.ok, true);
    assert.equal(bought.upgrades.hop, 1);
  });
});
