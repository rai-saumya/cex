import React, { useMemo, useState } from "react";
import { api } from "../lib/api";
import { Modal } from "./Modal";
import { fmt, fmtPrice } from "../lib/format";
import type { User } from "../lib/types";

export function PerpModal({
  pair,
  base,
  mid,
  user,
  leverage,
  onLeverageChange,
  onClose,
  onOpened,
  onRequireAuth,
}: {
  pair: string;
  base: string;
  mid: number;
  user: User | null;
  leverage: number;
  onLeverageChange: (leverage: number) => void;
  onClose: () => void;
  onOpened: () => void;
  onRequireAuth: () => void;
}) {
  const [side, setSide] = useState<"long" | "short">("long");
  const [size, setSize] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const notional = mid * (parseFloat(size) || 0);
  const margin = notional / leverage;

  async function submit() {
    if (!user) {
      onRequireAuth();
      return;
    }
    const sizeNum = parseFloat(size);
    if (!(sizeNum > 0)) {
      setError("Enter a size greater than 0");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.post("/api/perp/open", { pair, side, size: sizeNum, leverage });
      onOpened();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "failed to open position");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`${base}-PERP`} onClose={onClose} width="w-80">
      <p className="text-xs text-neutral-500 mb-4">
        Leveraged exposure tracking the {base} spot price. Simulated — PnL settles against your USDT balance when you
        close.
      </p>

      <div className="flex rounded-md overflow-hidden mb-3 border border-neutral-800">
        <button
          onClick={() => setSide("long")}
          className={`flex-1 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${side === "long" ? "bg-emerald-500 text-black" : "bg-neutral-900 text-neutral-400"}`}
        >
          Long
        </button>
        <button
          onClick={() => setSide("short")}
          className={`flex-1 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${side === "short" ? "bg-red-500 text-black" : "bg-neutral-900 text-neutral-400"}`}
        >
          Short
        </button>
      </div>

      <label htmlFor="perp-size" className="block text-xs text-neutral-500 mb-1">
        Size ({base})
      </label>
      <input
        id="perp-size"
        value={size}
        onChange={(e) => setSize(e.target.value)}
        inputMode="decimal"
        placeholder="0.00"
        className="w-full mb-3 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      />

      <div className="flex items-baseline justify-between mb-1">
        <label htmlFor="perp-leverage" className="text-xs text-neutral-500">
          Leverage
        </label>
        <span className="text-xs text-neutral-300">{leverage}x</span>
      </div>
      <input
        id="perp-leverage"
        type="range"
        min={1}
        max={50}
        value={leverage}
        onChange={(e) => onLeverageChange(Number(e.target.value))}
        className="w-full mb-3 accent-emerald-500"
      />

      <div className="flex justify-between text-xs text-neutral-500 mb-1">
        <span>Mark price</span>
        <span>{fmtPrice(mid)} USDT</span>
      </div>
      <div className="flex justify-between text-xs text-neutral-500 mb-3">
        <span>Required margin</span>
        <span>{fmt(margin)} USDT</span>
      </div>

      {error && (
        <p className="text-xs text-red-400 mb-3" role="alert">
          {error}
        </p>
      )}

      <button
        onClick={submit}
        disabled={submitting}
        className={`w-full py-2 rounded font-medium text-sm disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e11] ${side === "long" ? "bg-emerald-500 hover:bg-emerald-400 text-black focus-visible:ring-emerald-300" : "bg-red-500 hover:bg-red-400 text-black focus-visible:ring-red-300"}`}
      >
        {!user ? "Sign in to trade" : submitting ? "Opening…" : `Open ${side}`}
      </button>
    </Modal>
  );
}
