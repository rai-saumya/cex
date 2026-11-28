import React, { useState } from "react";
import { api } from "../lib/api";
import { fmt, fmtPrice } from "../lib/format";
import type { PerpPosition } from "../lib/types";

export function PositionsPanel({
  positions,
  loading,
  onChanged,
}: {
  positions: PerpPosition[];
  loading?: boolean;
  onChanged: () => void;
}) {
  const [closingId, setClosingId] = useState<number | null>(null);

  async function close(id: number) {
    setClosingId(id);
    try {
      await api.post(`/api/perp/close/${id}`);
      onChanged();
    } finally {
      setClosingId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-2 p-3">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="h-12 rounded bg-neutral-900 animate-pulse" />
        ))}
      </div>
    );
  }

  if (positions.length === 0) {
    return <p className="px-3 py-6 text-center text-sm text-neutral-500">No open positions. Open a leveraged trade to see it here.</p>;
  }

  return (
    <div className="divide-y divide-neutral-800">
      {positions.map((p) => (
        <div key={p.id} className="flex items-center justify-between px-3 py-2 text-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium">{p.pair}</span>
              <span className={`text-xs rounded px-1.5 py-0.5 ${p.side === "long" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                {p.side} {p.leverage}x
              </span>
            </div>
            <div className="text-xs text-neutral-500">
              {fmt(p.size, 4)} @ {fmtPrice(p.entry_price)}
            </div>
          </div>
          <div className="text-right">
            <div className={p.unrealizedPnl >= 0 ? "text-emerald-400" : "text-red-400"}>
              {p.unrealizedPnl >= 0 ? "+" : ""}
              {fmt(p.unrealizedPnl)} USDT
            </div>
            <button
              onClick={() => close(p.id)}
              disabled={closingId === p.id}
              className="text-xs text-neutral-400 hover:text-white underline underline-offset-2 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
            >
              {closingId === p.id ? "Closing…" : "Close"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
