import { describe, expect, it } from "vitest";
import { closedTradePct, tradeReturns } from "./tradeReturn";

describe("closedTradePct", () => {
  it.each([
    ["SELL", 103, 2, 6, 3],
    ["SELL", 97, 2, -6, -3],
    ["BUY", 97, 2, 6, 3],
    ["BUY", 103, 2, -6, -3],
    ["SELL", 103, 0.5, 1.5, 3],
    ["BUY", 42000, -0.001, 3, 100 / 15],
  ] as const)("uses the closed entry notional for %s at %s, size %s", (side, price, qty, profit, expected) => {
    expect(closedTradePct({ side, price, qty, profit })).toBeCloseTo(expected, 8);
  });
  it.each([
    { profit: 0 }, { profit: null }, { qty: 0 }, { qty: null }, { price: null },
    { price: -1 }, { profit: NaN }, { price: Infinity }, { qty: NaN },
    { side: "unknown" }, { profit: 100 }, { side: "BUY", profit: -101 },
  ])("leaves unknown or inconsistent results blank for %o", (fields) => {
    expect(closedTradePct({ side: "SELL", price: 100, qty: 1, profit: 2, ...fields })).toBeNull();
  });
});

it("suppresses ambiguous same-symbol reversals before side filtering", () => {
  const fill = { symbol: "SOLUSDT", price: 103, qty: 2, profit: 6, side: "SELL", bar_time: "2026-12-16T01:00Z" };
  const rows = tradeReturns([fill, { ...fill, side: "BUY", profit: 0 }, { ...fill, symbol: "XAUUSDT" }]);
  expect(rows.map(t => t.pct)).toEqual([null, null, 3]);
});
