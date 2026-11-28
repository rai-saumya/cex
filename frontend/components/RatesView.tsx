import React from "react";
import { useRates } from "../hooks/useRates";

export function RatesView() {
  const { rates, loading } = useRates();
  const lendable = rates.filter((r) => r.lendApy > 0);

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-2xl">
      <h1 className="text-lg font-semibold mb-1">Rates</h1>
      <p className="text-sm text-neutral-500 mb-6">Current lend and borrow APY across every lendable asset.</p>

      {loading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 rounded bg-neutral-900 animate-pulse" />
          ))}
        </div>
      ) : lendable.length === 0 ? (
        <p className="text-sm text-neutral-500">No lendable assets right now.</p>
      ) : (
        <div className="rounded-lg border border-neutral-800 overflow-hidden">
          <div className="grid grid-cols-3 gap-2 px-4 py-2 border-b border-neutral-800 text-xs text-neutral-500">
            <span>Asset</span>
            <span className="text-right">Lend APY</span>
            <span className="text-right">Borrow APY</span>
          </div>
          <div className="divide-y divide-neutral-800">
            {lendable.map((r) => (
              <div key={r.symbol} className="grid grid-cols-3 gap-2 px-4 py-2.5 text-sm">
                <span className="font-medium">{r.symbol.split("/")[0]}</span>
                <span className="text-right text-emerald-400">{r.lendApy.toFixed(2)}%</span>
                <span className="text-right text-red-400">{r.borrowApy.toFixed(2)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
