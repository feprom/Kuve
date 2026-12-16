// Linear USDT futures. Invert realized PnL for the closed quantity only.
// A sale closes a long and a purchase closes a short. Fees and funding are
// recorded separately. This is the same entry-notional basis as AccountView.
type Execution = {
  side: string;
  price: number | null;
  qty: number | null;
  profit: number | null;
};

export function closedTradePct({ side, price, qty, profit }: Execution): number | null {
  // A zero may also mean an opening or a missing fill. Do not invent a return.
  if (!price || price <= 0 || !qty || !profit || !Number.isFinite(profit)) return null;
  if (side !== "BUY" && side !== "SELL") return null;
  const exit = Math.abs(qty) * price;
  const entry = side === "SELL" ? exit - profit : exit + profit;
  if (!Number.isFinite(entry) || entry <= 0) return null;
  const pct = (profit / entry) * 100;
  return Number.isFinite(pct) ? pct : null;
}

// A close and reopen on one candle can share a PnL attribution. Do not
// divide the old position's PnL by the new order size in that case.
export function tradeReturns<T extends Execution & { symbol: string; bar_time: string | null }>(trades: T[]) {
  const key = (trade: T) => trade.symbol + ":" + trade.bar_time;
  const counts = new Map<string, number>();
  for (const t of trades) counts.set(key(t), (counts.get(key(t)) ?? 0) + 1);
  return trades.map(t => ({
    ...t,
    pct: t.bar_time && counts.get(key(t)) !== 1 ? null : closedTradePct(t),
  }));
}
