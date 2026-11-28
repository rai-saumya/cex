import React, { useState } from "react";
import { api } from "../lib/api";
import { fmt } from "../lib/format";
import { useLending } from "../hooks/useLending";
import { usePortfolio } from "../hooks/usePortfolio";
import type { User } from "../lib/types";

function LendRow({
  asset,
  apy,
  available,
  principal,
  onChanged,
}: {
  asset: string;
  apy: number;
  available: number;
  principal: number;
  onChanged: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(kind: "lend" | "withdraw") {
    const value = parseFloat(amount);
    if (!(value > 0)) {
      setError("Enter an amount greater than 0");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.post(kind === "lend" ? "/api/lend" : "/api/lend/withdraw", { asset, amount: value });
      setAmount("");
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "action failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-[1fr_auto] gap-4 items-center border-b border-neutral-800 py-3 last:border-0">
      <div>
        <div className="flex items-center gap-2">
          <span className="font-medium">{asset}</span>
          <span className="text-xs text-emerald-400">{apy.toFixed(2)}% APY</span>
        </div>
        <div className="text-xs text-neutral-500">
          Available: {fmt(available, 4)} · Lent: {fmt(principal, 4)}
        </div>
        {error && (
          <p className="text-xs text-red-400 mt-1" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={`lend-amount-${asset}`} className="sr-only">
          Amount of {asset}
        </label>
        <input
          id={`lend-amount-${asset}`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="decimal"
          placeholder="0.00"
          className="w-28 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        />
        <button
          onClick={() => act("lend")}
          disabled={busy}
          className="rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black text-sm font-medium px-3 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        >
          Lend
        </button>
        <button
          onClick={() => act("withdraw")}
          disabled={busy || principal <= 0}
          className="rounded border border-neutral-700 hover:bg-neutral-900 disabled:opacity-50 text-sm font-medium px-3 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          Withdraw
        </button>
      </div>
    </div>
  );
}

export function LendView({ user }: { user: User | null }) {
  const { catalog, positions, loading, refresh } = useLending(user);
  const { portfolio, refresh: refreshPortfolio } = usePortfolio(user);

  function onChanged() {
    refresh();
    refreshPortfolio();
  }

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-12 text-center">
        <p className="text-sm font-medium text-neutral-300">Sign in to lend</p>
        <p className="text-xs text-neutral-500">Your balances earn APY while they're lent out.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-2xl">
      <h1 className="text-lg font-semibold mb-1">Lend</h1>
      <p className="text-sm text-neutral-500 mb-6">Lend your balances to earn yield. Simulated APY accrues continuously.</p>

      {loading && catalog.length === 0 ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 rounded bg-neutral-900 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-neutral-800 px-4">
          {catalog.map((c) => (
            <LendRow
              key={c.asset}
              asset={c.asset}
              apy={c.apy}
              available={portfolio?.balances.find((b) => b.asset === c.asset)?.amount ?? 0}
              principal={positions.find((p) => p.asset === c.asset)?.principal ?? 0}
              onChanged={onChanged}
            />
          ))}
        </div>
      )}
    </div>
  );
}
