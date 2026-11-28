import React, { useMemo, useState } from "react";
import { api } from "../lib/api";
import { fmt, fmtPrice } from "../lib/format";
import type { Portfolio, User } from "../lib/types";

export function OrderForm({
  pair,
  base,
  quote,
  mid,
  bestBid,
  bestAsk,
  user,
  portfolio,
  onRequireAuth,
  onFilled,
  onOpenMargin,
}: {
  pair: string;
  base: string;
  quote: string;
  mid: number;
  bestBid: number;
  bestAsk: number;
  user: User | null;
  portfolio: Portfolio | null;
  onRequireAuth: () => void;
  onFilled: () => void;
  onOpenMargin: () => void;
}) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [orderType, setOrderType] = useState<"limit" | "market">("market");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const quoteBalance = portfolio?.balances.find((b) => b.asset === quote)?.amount ?? 0;
  const baseBalance = portfolio?.balances.find((b) => b.asset === base)?.amount ?? 0;
  const available = side === "buy" ? quoteBalance : baseBalance;
  const maxSize = side === "buy" ? (mid ? quoteBalance / mid : 0) : baseBalance;

  const total = useMemo(() => mid * (parseFloat(amount) || 0), [mid, amount]);
  const sliderPct = maxSize > 0 ? Math.min(100, ((parseFloat(amount) || 0) / maxSize) * 100) : 0;

  function setFromPct(pct: number) {
    setAmount(maxSize > 0 ? (maxSize * (pct / 100)).toFixed(6) : "0");
  }

  async function submit() {
    if (!user) {
      onRequireAuth();
      return;
    }
    const size = parseFloat(amount);
    if (!(size > 0)) {
      setStatus({ kind: "error", text: "Enter an amount greater than 0" });
      return;
    }
    setSubmitting(true);
    setStatus(null);
    try {
      await api.post("/api/orders", { pair, side, size });
      setStatus({ kind: "ok", text: `Filled at ${fmtPrice(mid)} ${quote}` });
      setAmount("");
      onFilled();
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "order failed" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="p-3">
      <div className="flex rounded-md overflow-hidden mb-3 border border-neutral-800">
        <button
          onClick={() => setSide("buy")}
          className={`flex-1 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${side === "buy" ? "bg-emerald-500 text-black" : "bg-neutral-900 text-neutral-400"}`}
        >
          Buy
        </button>
        <button
          onClick={() => setSide("sell")}
          className={`flex-1 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${side === "sell" ? "bg-red-500 text-black" : "bg-neutral-900 text-neutral-400"}`}
        >
          Sell
        </button>
      </div>

      <div className="flex gap-4 mb-3 text-sm">
        <button
          onClick={() => setOrderType("limit")}
          className={`pb-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${orderType === "limit" ? "border-white text-white" : "border-transparent text-neutral-500"}`}
        >
          Limit
        </button>
        <button
          onClick={() => setOrderType("market")}
          className={`pb-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${orderType === "market" ? "border-white text-white" : "border-transparent text-neutral-500"}`}
        >
          Market
        </button>
        <button
          disabled
          className="pb-1 border-b-2 border-transparent text-neutral-700 cursor-not-allowed"
          title="Conditional orders aren't available in this demo"
        >
          Conditional
        </button>
      </div>

      <div className="flex items-baseline justify-between mb-1">
        <label htmlFor="order-price" className="block text-xs text-neutral-500">
          Price ({quote})
        </label>
        <div className="flex gap-2 text-[11px] text-neutral-500">
          <span>bid {fmtPrice(bestBid)}</span>
          <span>ask {fmtPrice(bestAsk)}</span>
        </div>
      </div>
      <input
        id="order-price"
        value={fmtPrice(mid)}
        readOnly
        className="w-full mb-3 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm text-neutral-400"
      />
      <div className="flex items-baseline justify-between mb-1">
        <label htmlFor="order-amount" className="block text-xs text-neutral-500">
          Amount ({base})
        </label>
        {user && (
          <span className="text-[11px] text-neutral-500">
            Available: {fmt(available, 4)} {side === "buy" ? quote : base}
          </span>
        )}
      </div>
      <input
        id="order-amount"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="0.00"
        inputMode="decimal"
        className="w-full mb-2 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      />

      <input
        type="range"
        min={0}
        max={100}
        value={Number.isFinite(sliderPct) ? sliderPct : 0}
        onChange={(e) => setFromPct(Number(e.target.value))}
        aria-label="Percent of available balance"
        className="w-full mb-1 accent-emerald-500"
      />
      <div className="flex justify-between text-[11px] text-neutral-500 mb-3">
        <span>0%</span>
        <span>100%</span>
      </div>

      <div className="flex justify-between text-xs text-neutral-500 mb-3">
        <span>Order Value</span>
        <span>
          {fmt(total)} {quote}
        </span>
      </div>

      {status && (
        <p className={`mb-3 text-xs ${status.kind === "ok" ? "text-emerald-400" : "text-red-400"}`} role="status">
          {status.text}
        </p>
      )}

      <button
        onClick={submit}
        disabled={submitting}
        className={`w-full py-2 rounded font-medium text-sm disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e11] ${side === "buy" ? "bg-emerald-500 hover:bg-emerald-400 text-black focus-visible:ring-emerald-300" : "bg-red-500 hover:bg-red-400 text-black focus-visible:ring-red-300"}`}
      >
        {!user ? "Sign in to trade" : submitting ? "Submitting…" : `${side === "buy" ? "Buy" : "Sell"} ${base}`}
      </button>

      <button
        onClick={onOpenMargin}
        className="mt-3 w-full flex items-center justify-between rounded-md border border-neutral-800 px-3 py-2 text-left hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        <span>
          <span className="block text-sm font-medium">Trade {base}-PERP</span>
          <span className="block text-xs text-neutral-500">Long or short {base} with up to 50x leverage</span>
        </span>
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
