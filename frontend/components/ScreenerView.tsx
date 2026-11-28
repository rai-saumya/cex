import React, { useMemo, useState } from "react";
import { fmtCompact, fmtPrice } from "../lib/format";
import type { Category, Instrument } from "../lib/types";

type SortKey = "symbol" | "last" | "changePct" | "volume";

export function ScreenerView({ instruments, onSelectPair }: { instruments: Instrument[]; onSelectPair: (symbol: string) => void }) {
  const [category, setCategory] = useState<Category | "all">("all");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("changePct");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);

  const categories: (Category | "all")[] = ["all", "crypto", "stock", "index", "commodity"];

  const rows = useMemo(() => {
    let list = instruments;
    if (category !== "all") list = list.filter((i) => i.category === category);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((i) => i.symbol.toLowerCase().includes(q) || i.name.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => {
      const av = sortKey === "symbol" ? a.symbol : a[sortKey];
      const bv = sortKey === "symbol" ? b.symbol : b[sortKey];
      if (typeof av === "string" || typeof bv === "string") return sortDir * String(av).localeCompare(String(bv));
      return sortDir * ((av as number) - (bv as number));
    });
  }, [instruments, category, query, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortKey(key);
      setSortDir(-1);
    }
  }

  function SortHeader({ label, k }: { label: string; k: SortKey }) {
    return (
      <button
        onClick={() => toggleSort(k)}
        className="flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
      >
        {label}
        {sortKey === k && <span aria-hidden="true">{sortDir === 1 ? "↑" : "↓"}</span>}
      </button>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <h1 className="text-lg font-semibold mb-1">Screener</h1>
      <p className="text-sm text-neutral-500 mb-4">Filter and sort every market on the platform.</p>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex rounded-md border border-neutral-800 overflow-hidden text-sm">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 font-medium capitalize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${
                category === c ? "bg-neutral-800 text-white" : "text-neutral-500 hover:bg-neutral-900"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <label htmlFor="screener-search" className="sr-only">
          Search markets
        </label>
        <input
          id="screener-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search…"
          className="bg-neutral-900 border border-neutral-800 rounded px-3 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        />
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-neutral-500">No markets match your filters.</p>
      ) : (
        <div className="rounded-lg border border-neutral-800 overflow-hidden">
          <div className="grid grid-cols-[1fr_120px_120px_120px] gap-2 px-4 py-2 border-b border-neutral-800">
            <SortHeader label="Market" k="symbol" />
            <div className="text-right">
              <SortHeader label="Price" k="last" />
            </div>
            <div className="text-right">
              <SortHeader label="24H Change" k="changePct" />
            </div>
            <div className="text-right">
              <SortHeader label="24H Volume" k="volume" />
            </div>
          </div>
          <div className="divide-y divide-neutral-800">
            {rows.map((r) => (
              <button
                key={r.symbol}
                onClick={() => onSelectPair(r.symbol)}
                className="grid w-full grid-cols-[1fr_120px_120px_120px] gap-2 px-4 py-2.5 text-sm text-left hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
              >
                <span>
                  <span className="font-medium">{r.symbol}</span> <span className="text-neutral-500">{r.name}</span>
                </span>
                <span className="text-right">${fmtPrice(r.last)}</span>
                <span className={`text-right ${r.changePct >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                  {r.changePct >= 0 ? "+" : ""}
                  {r.changePct.toFixed(2)}%
                </span>
                <span className="text-right text-neutral-400">{fmtCompact(r.volume)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
