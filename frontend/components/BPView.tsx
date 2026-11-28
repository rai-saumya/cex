import React from "react";
import { fmt } from "../lib/format";
import { usePoints } from "../hooks/usePoints";
import type { User } from "../lib/types";

export function BPView({ user }: { user: User | null }) {
  const { state, loading } = usePoints(user);

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-12 text-center">
        <p className="text-sm font-medium text-neutral-300">Sign in to see your BP</p>
        <p className="text-xs text-neutral-500">Backpack Points earn from trading, depositing, and lending.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-2xl">
      <h1 className="text-lg font-semibold mb-1">BP</h1>
      <p className="text-sm text-neutral-500 mb-6">Earn Backpack Points for activity on the platform. Redeem them under Rewards.</p>

      <p className="text-3xl font-semibold mb-6">
        {loading && !state ? (
          <span className="inline-block h-8 w-24 rounded bg-neutral-900 animate-pulse align-middle" />
        ) : (
          `${fmt(state?.balance ?? 0, 0)} BP`
        )}
      </p>

      <h2 className="text-sm font-medium text-neutral-400 mb-2">How to earn</h2>
      <div className="rounded-lg border border-neutral-800 divide-y divide-neutral-800 mb-8">
        {state &&
          Object.values(state.rules).map((rule) => (
            <div key={rule.label} className="px-4 py-3 text-sm">
              {rule.label}
            </div>
          ))}
      </div>

      <h2 className="text-sm font-medium text-neutral-400 mb-2">History</h2>
      {loading && !state ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-10 rounded bg-neutral-900 animate-pulse" />
          ))}
        </div>
      ) : !state || state.history.length === 0 ? (
        <p className="text-sm text-neutral-500">No BP activity yet. Deposit, trade, or lend to start earning.</p>
      ) : (
        <div className="rounded-lg border border-neutral-800 divide-y divide-neutral-800">
          {state.history.map((h) => (
            <div key={h.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="capitalize text-neutral-300">{h.reason.replace(/_/g, " ")}</span>
              <span className={h.amount >= 0 ? "text-emerald-400" : "text-red-400"}>
                {h.amount >= 0 ? "+" : ""}
                {fmt(h.amount, 0)} BP
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
