import React, { useState } from "react";
import { MultiLineChart } from "./MultiLineChart";
import { useCandleSeries } from "../hooks/useCandleSeries";
import type { Instrument } from "../lib/types";

const PALETTE = ["#0ecb81", "#f6465d", "#f0b90b", "#60a5fa", "#c084fc", "#f472b6"];

export function GraphsView({ instruments }: { instruments: Instrument[] }) {
  const [selected, setSelected] = useState<string[]>(["BTC/USDT", "ETH/USDT"]);
  const { series, loading } = useCandleSeries(selected, 240);

  function toggle(symbol: string) {
    setSelected((cur) => {
      if (cur.includes(symbol)) return cur.filter((s) => s !== symbol);
      if (cur.length >= 6) return cur;
      return [...cur, symbol];
    });
  }

  const chartSeries = selected.map((s, i) => {
    const closes = series[s] ?? [];
    const base = closes[0] ?? 1;
    return { label: s, color: PALETTE[i % PALETTE.length]!, points: closes.map((c) => ((c - base) / base) * 100) };
  });

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <h1 className="text-lg font-semibold mb-1">Graphs</h1>
      <p className="text-sm text-neutral-500 mb-4">Compare normalized performance across up to 6 markets.</p>

      <div className="flex flex-wrap gap-2 mb-6">
        {instruments.map((i) => {
          const active = selected.includes(i.symbol);
          return (
            <button
              key={i.symbol}
              onClick={() => toggle(i.symbol)}
              aria-pressed={active}
              className={`rounded-full px-3 py-1.5 text-xs font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                active ? "bg-neutral-800 border-neutral-700 text-white" : "border-neutral-800 text-neutral-500 hover:bg-neutral-900"
              }`}
            >
              {i.symbol}
            </button>
          );
        })}
      </div>

      <div className="h-80 rounded-lg border border-neutral-800 p-4">
        {loading ? (
          <div className="h-full w-full rounded bg-neutral-900 animate-pulse" />
        ) : selected.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-neutral-500">
            Select at least one market above
          </div>
        ) : (
          <MultiLineChart series={chartSeries} />
        )}
      </div>

      <div className="flex flex-wrap gap-4 mt-3">
        {chartSeries.map((s) => (
          <span key={s.label} className="flex items-center gap-1.5 text-xs text-neutral-400">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} aria-hidden="true" />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
