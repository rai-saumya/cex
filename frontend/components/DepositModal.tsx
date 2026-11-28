import React, { useState } from "react";
import { api } from "../lib/api";
import { Modal } from "./Modal";

export function DepositModal({ onClose, onDeposited }: { onClose: () => void; onDeposited: () => void }) {
  const [amount, setAmount] = useState("1000");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function submit() {
    const value = parseFloat(amount);
    if (!(value > 0)) {
      setError("Enter an amount greater than 0");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.post("/api/wallet/deposit", { amount: value });
      setDone(true);
      onDeposited();
    } catch (err) {
      setError(err instanceof Error ? err.message : "deposit failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Deposit" onClose={onClose} width="w-80">
      {done ? (
        <div className="text-center py-4">
          <p className="text-sm font-medium text-emerald-400">Deposit complete</p>
          <p className="mt-1 text-xs text-neutral-500">Your USDT balance has been credited.</p>
          <button
            onClick={onClose}
            className="mt-4 w-full py-2 rounded font-medium text-sm bg-emerald-500 hover:bg-emerald-400 text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            Done
          </button>
        </div>
      ) : (
        <>
          <p className="text-xs text-neutral-500 mb-4">
            This is a simulated deposit for demo purposes — it credits USDT to your balance instantly, with no real
            payment involved.
          </p>
          <label htmlFor="deposit-amount" className="block text-xs text-neutral-500 mb-1">
            Amount (USDT)
          </label>
          <input
            id="deposit-amount"
            type="number"
            inputMode="decimal"
            min="0"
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
            {submitting ? "Depositing…" : "Deposit"}
          </button>
        </>
      )}
    </Modal>
  );
}
