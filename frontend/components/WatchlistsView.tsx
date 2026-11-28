import React, { useMemo, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { useWatchlists } from "../hooks/useWatchlists";
import { fmtPrice } from "../lib/format";
import type { Instrument, User } from "../lib/types";

export function WatchlistsView({
  instruments,
  user,
  onSelectPair,
}: {
  instruments: Instrument[];
  user: User | null;
  onSelectPair: (symbol: string) => void;
}) {
  const { watchlists, loading, create, remove, addSymbol, removeSymbol } = useWatchlists(user);
  const [newName, setNewName] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);
  const [query, setQuery] = useState("");

  const bySymbol = useMemo(() => Object.fromEntries(instruments.map((i) => [i.symbol, i])), [instruments]);
  const active = watchlists.find((w) => w.id === activeId) ?? watchlists[0];

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.trim().toLowerCase();
    return instruments.filter((i) => i.symbol.toLowerCase().includes(q) || i.name.toLowerCase().includes(q)).slice(0, 6);
  }, [query, instruments]);

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-12 text-center">
        <p className="text-sm font-medium text-neutral-300">Sign in to use watchlists</p>
        <p className="text-xs text-neutral-500">Create custom lists of markets to track.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="w-64 shrink-0 border-r border-neutral-800 p-4 overflow-y-auto">
        <h1 className="text-sm font-medium text-neutral-400 mb-3">Watchlists</h1>
        <div className="flex gap-1 mb-3">
          <label htmlFor="new-watchlist" className="sr-only">
            New watchlist name
          </label>
          <input
            id="new-watchlist"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && newName.trim()) {
                create(newName.trim());
                setNewName("");
              }
            }}
            placeholder="New list name"
            className="flex-1 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          />
          <button
            onClick={() => {
              if (newName.trim()) {
                create(newName.trim());
                setNewName("");
              }
            }}
            aria-label="Create watchlist"
            className="rounded bg-neutral-800 hover:bg-neutral-700 p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {loading && watchlists.length === 0 ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-9 rounded bg-neutral-900 animate-pulse" />
            ))}
          </div>
        ) : watchlists.length === 0 ? (
          <p className="text-xs text-neutral-500">No watchlists yet. Create one above.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {watchlists.map((w) => (
              <li key={w.id} className="flex items-center">
                <button
                  onClick={() => setActiveId(w.id)}
                  className={`flex-1 text-left rounded px-2 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    (active?.id ?? watchlists[0]?.id) === w.id ? "bg-neutral-800 text-white" : "text-neutral-400 hover:bg-neutral-900"
                  }`}
                >
                  {w.name} <span className="text-neutral-600">({w.symbols.length})</span>
                </button>
                <button
                  onClick={() => remove(w.id)}
                  aria-label={`Delete ${w.name}`}
                  className="p-1.5 rounded hover:bg-neutral-900 text-neutral-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {!active ? (
          <p className="text-sm text-neutral-500">Create a watchlist to get started.</p>
        ) : (
          <>
            <h2 className="text-lg font-semibold mb-3">{active.name}</h2>

            <div className="relative mb-4 max-w-sm">
              <label htmlFor="watchlist-add" className="sr-only">
                Add a market
              </label>
              <input
                id="watchlist-add"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Add a market…"
                className="w-full bg-neutral-900 border border-neutral-800 rounded px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              />
              {results.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full rounded-md border border-neutral-800 bg-[#14171c] shadow-lg overflow-hidden">
                  {results.map((r) => (
                    <li key={r.symbol}>
                      <button
                        onClick={() => {
                          addSymbol(active.id, r.symbol);
                          setQuery("");
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
                      >
                        <span>
                          {r.symbol} <span className="text-neutral-500">{r.name}</span>
                        </span>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {active.symbols.length === 0 ? (
              <div className="rounded-lg border border-neutral-800 p-6 text-center">
                <p className="text-sm text-neutral-300">No markets in this list</p>
                <p className="mt-1 text-xs text-neutral-500">Search above to add one.</p>
              </div>
            ) : (
              <div className="rounded-lg border border-neutral-800 divide-y divide-neutral-800">
                {active.symbols.map((symbol) => {
                  const inst = bySymbol[symbol];
                  return (
                    <div key={symbol} className="flex items-center justify-between px-4 py-3 text-sm">
                      <button
                        onClick={() => onSelectPair(symbol)}
                        className="font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
                      >
                        {symbol}
                      </button>
                      <div className="flex items-center gap-3">
                        {inst && (
                          <>
                            <span>${fmtPrice(inst.last)}</span>
                            <span className={inst.changePct >= 0 ? "text-emerald-400" : "text-red-400"}>
                              {inst.changePct >= 0 ? "+" : ""}
                              {inst.changePct.toFixed(2)}%
                            </span>
                          </>
                        )}
                        <button
                          onClick={() => removeSymbol(active.id, symbol)}
                          aria-label={`Remove ${symbol}`}
                          className="p-1 rounded hover:bg-neutral-800 text-neutral-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
