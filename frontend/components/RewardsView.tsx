import React, { useState } from "react";
import { api } from "../lib/api";
import { fmt } from "../lib/format";
import { useRewards } from "../hooks/useRewards";
import type { Reward, User } from "../lib/types";

export function RewardsView({ user }: { user: User | null }) {
  const { state, loading, refresh } = useRewards(user);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-12 text-center">
        <p className="text-sm font-medium text-neutral-300">Sign in to see rewards</p>
        <p className="text-xs text-neutral-500">Redeem your BP for USDT credit.</p>
      </div>
    );
  }

  async function redeem(reward: Reward) {
    setRedeemingId(reward.id);
    setError(null);
    try {
      await api.post("/api/rewards/redeem", { rewardId: reward.id });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "redeem failed");
    } finally {
      setRedeemingId(null);
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-2xl">
      <h1 className="text-lg font-semibold mb-1">Rewards</h1>
      <p className="text-sm text-neutral-500 mb-4">Redeem BP for instant USDT credit.</p>

      <p className="text-sm text-neutral-400 mb-6">
        Balance:{" "}
        <span className="text-white font-medium">
          {loading && !state ? "…" : `${fmt(state?.pointsBalance ?? 0, 0)} BP`}
        </span>
      </p>

      {error && (
        <p className="text-xs text-red-400 mb-4" role="alert">
          {error}
        </p>
      )}

      {loading && !state ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 rounded bg-neutral-900 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {state?.catalog.map((r) => {
            const canAfford = (state.pointsBalance ?? 0) >= r.cost;
            return (
              <div key={r.id} className="rounded-lg border border-neutral-800 p-4 flex flex-col gap-2">
                <div className="text-sm font-medium">{r.title}</div>
                <div className="text-xs text-neutral-500">{r.description}</div>
                <div className="text-xs text-neutral-400 mt-auto">{fmt(r.cost, 0)} BP</div>
                <button
                  onClick={() => redeem(r)}
                  disabled={!canAfford || redeemingId === r.id}
                  className="mt-2 w-full rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black text-sm font-medium py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  {redeemingId === r.id ? "Redeeming…" : canAfford ? "Redeem" : "Not enough BP"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
