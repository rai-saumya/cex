import React from "react";
import type { Trade } from "../lib/types";
import { fmt, fmtPrice } from "../lib/format";

export function TradeHistory({ trades, loading }: { trades: Trade[]; loading?: boolean }) {
  if (loading) {
    return (
      <div className="flex flex-col gap-1 p-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-5 rounded bg-neutral-900 animate-pulse" />
        ))}
      </div>
    );
  }

  if (trades.length === 0) {
    return <p className="px-3 py-6 text-center text-sm text-neutral-500">No trades yet. Place the first order.</p>;
  }

  return (
    <div className="text-xs font-mono">
      <div className="grid grid-cols-3 px-3 py-1 text-neutral-500">
        <span>Price</span>
        <span className="text-right">Size</span>
        <span className="text-right">Time</span>
      </div>
      <div className="max-h-64 overflow-y-auto">
        {trades.map((t) => (
          <div key={t.id} className="grid grid-cols-3 px-3 py-0.5">
            <span className={t.side === "buy" ? "text-emerald-400" : "text-red-400"}>{fmtPrice(t.price)}</span>
            <span className="text-right">{fmt(t.size, 3)}</span>
            <span className="text-right text-neutral-500">{new Date(t.time).toLocaleTimeString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
