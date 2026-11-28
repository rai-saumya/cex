import React from "react";
import type { OrderRow } from "../lib/types";
import { fmtPrice, fmt } from "../lib/format";

export function OrderBook({
  mid,
  book,
  base,
  quote,
  loading,
}: {
  mid: number;
  book: { bids: OrderRow[]; asks: OrderRow[] };
  base: string;
  quote: string;
  loading?: boolean;
}) {
  const { bids, asks } = book;

  if (loading) {
    return (
      <div className="flex flex-col gap-1 p-3">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-5 rounded bg-neutral-900 animate-pulse" />
        ))}
      </div>
    );
  }

  const maxTotal = Math.max(asks[asks.length - 1]?.total ?? 1, bids[bids.length - 1]?.total ?? 1);
  const bidVolume = bids.reduce((s, r) => s + r.size, 0);
  const askVolume = asks.reduce((s, r) => s + r.size, 0);
  const totalVolume = bidVolume + askVolume || 1;
  const bidShare = (bidVolume / totalVolume) * 100;

  return (
    <div className="flex flex-col text-xs font-mono">
      <div className="grid grid-cols-3 px-3 py-1 text-neutral-500">
        <span>Price ({quote})</span>
        <span className="text-right">Size ({base})</span>
        <span className="text-right">Total ({base})</span>
      </div>
      <div className="flex flex-col-reverse">
        {asks
          .slice()
          .reverse()
          .map((r) => (
            <div key={r.price} className="relative grid grid-cols-3 px-3 py-0.5">
              <div className="absolute inset-y-0 right-0 bg-red-500/10" style={{ width: `${(r.total / maxTotal) * 100}%` }} />
              <span className="relative text-red-400">{fmtPrice(r.price)}</span>
              <span className="relative text-right">{fmt(r.size, 3)}</span>
              <span className="relative text-right text-neutral-400">{fmt(r.total, 3)}</span>
            </div>
          ))}
      </div>
      <div className="px-3 py-2 text-lg font-semibold text-emerald-400 border-y border-neutral-800 my-1">
        {fmtPrice(mid)}
      </div>
      <div className="flex flex-col">
        {bids.map((r) => (
          <div key={r.price} className="relative grid grid-cols-3 px-3 py-0.5">
            <div className="absolute inset-y-0 right-0 bg-emerald-500/10" style={{ width: `${(r.total / maxTotal) * 100}%` }} />
            <span className="relative text-emerald-400">{fmtPrice(r.price)}</span>
            <span className="relative text-right">{fmt(r.size, 3)}</span>
            <span className="relative text-right text-neutral-400">{fmt(r.total, 3)}</span>
          </div>
        ))}
      </div>

      <div className="mt-2 px-3 pb-3">
        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
          <div className="bg-emerald-500" style={{ width: `${bidShare}%` }} />
          <div className="bg-red-500" style={{ width: `${100 - bidShare}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-[11px]">
          <span className="text-emerald-400">{bidShare.toFixed(0)}%</span>
          <span className="text-red-400">{(100 - bidShare).toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
}
