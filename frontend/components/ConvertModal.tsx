import React, { useState } from "react";
import { api } from "../lib/api";
import { Modal } from "./Modal";
import type { Balance } from "../lib/types";
import { fmt } from "../lib/format";

export function ConvertModal({
  balances,
  onClose,
  onConverted,
}: {
  balances: Balance[];
  onClose: () => void;
  onConverted: () => void;
}) {
  const assets = balances.map((b) => b.asset);
  const [from, setFrom] = useState(assets[0] ?? "USDT");
  const [to, setTo] = useState(assets.find((a) => a !== assets[0]) ?? "BTC");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ received: number } | null>(null);

  if (assets.length < 2) {
    return (
      <Modal title="Convert" onClose={onClose} width="w-80">
        <p className="text-sm text-neutral-300">Nothing to convert yet</p>
        <p className="mt-2 text-xs text-neutral-500">
          You need balances in at least two assets to convert between them. Deposit USDT and place a trade first.
        </p>
        <button
          onClick={onClose}
          className="mt-4 w-full py-2 rounded font-medium text-sm border border-neutral-800 hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          Close
        </button>
      </Modal>
    );
  }

  async function submit() {
    const value = parseFloat(amount);
    if (!(value > 0)) {
      setError("Enter an amount greater than 0");
      return;
    }
    if (from === to) {
      setError("Choose two different assets");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const data = await api.post<{ received: number }>("/api/wallet/convert", { from, to, amount: value });
      setResult(data);
      onConverted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "convert failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Convert" onClose={onClose} width="w-80">
      {result ? (
        <div className="text-center py-4">
          <p className="text-sm font-medium text-emerald-400">Converted</p>
          <p className="mt-1 text-xs text-neutral-500">
            Received {fmt(result.received, 6)} {to}
          </p>
          <button
            onClick={onClose}
            className="mt-4 w-full py-2 rounded font-medium text-sm bg-emerald-500 hover:bg-emerald-400 text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            Done
          </button>
        </div>
      ) : (
        <>
          <label htmlFor="convert-from" className="block text-xs text-neutral-500 mb-1">
            From
          </label>
          <select
            id="convert-from"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full mb-3 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            {assets.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <label htmlFor="convert-to" className="block text-xs text-neutral-500 mb-1">
            To
          </label>
          <select
            id="convert-to"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full mb-3 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            {assets.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <label htmlFor="convert-amount" className="block text-xs text-neutral-500 mb-1">
            Amount ({from})
          </label>
          <input
            id="convert-amount"
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full mb-3 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          />

          {error && (
            <p className="text-xs text-red-400 mb-3" role="alert">
              {error}
            </p>
          )}

          <button
            onClick={submit}
            disabled={submitting}
            className="w-full py-2 rounded font-medium text-sm bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            {submitting ? "Converting…" : "Convert"}
          </button>
        </>
      )}
    </Modal>
  );
}
