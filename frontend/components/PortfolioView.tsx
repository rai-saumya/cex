import React from "react";
import { fmt } from "../lib/format";
import { usePortfolio } from "../hooks/usePortfolio";
import { usePerpPositions } from "../hooks/usePerpPositions";
import { PositionsPanel } from "./PositionsPanel";
import type { User } from "../lib/types";

export function PortfolioView({ user, onDeposit }: { user: User | null; onDeposit: () => void }) {
  const { portfolio, loading, refresh } = usePortfolio(user);
  const { positions, loading: positionsLoading, refresh: refreshPositions } = usePerpPositions(user);

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-12 text-center">
        <p className="text-sm font-medium text-neutral-300">Sign in to see your portfolio</p>
        <p className="text-xs text-neutral-500">Your balances and positions will show up here.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-3xl">
      <h1 className="text-lg font-semibold mb-1">Portfolio</h1>
      <p className="text-3xl font-semibold mb-6">
        {loading && !portfolio ? (
          <span className="inline-block h-8 w-40 rounded bg-neutral-900 animate-pulse align-middle" />
        ) : (
          `$${fmt(portfolio?.totalValueUsd ?? 0)}`
        )}
      </p>

      <h2 className="text-sm font-medium text-neutral-400 mb-2">Balances</h2>
      {loading && !portfolio ? (
        <div className="flex flex-col gap-2 mb-8">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 rounded bg-neutral-900 animate-pulse" />
          ))}
        </div>
      ) : !portfolio || portfolio.balances.length === 0 ? (
        <div className="rounded-lg border border-neutral-800 p-6 text-center mb-8">
          <p className="text-sm font-medium text-neutral-300">No balances yet</p>
          <p className="mt-1 text-xs text-neutral-500">Deposit to start trading.</p>
          <button
            onClick={onDeposit}
            className="mt-3 rounded-full bg-white hover:bg-neutral-200 text-black px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            Deposit
          </button>
        </div>
      ) : (
        <div className="rounded-lg border border-neutral-800 divide-y divide-neutral-800 mb-8">
          {portfolio.balances.map((b) => (
            <div key={b.asset} className="flex items-center justify-between px-4 py-3">
              <span className="font-medium">{b.asset}</span>
              <div className="text-right">
                <div>{fmt(b.amount, 4)}</div>
                <div className="text-xs text-neutral-500">${fmt(b.valueUsd)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="text-sm font-medium text-neutral-400 mb-2">Open Positions</h2>
      <div className="rounded-lg border border-neutral-800">
        <PositionsPanel
          positions={positions}
          loading={positionsLoading}
          onChanged={() => {
            refreshPositions();
            refresh();
          }}
        />
      </div>
    </div>
  );
}
