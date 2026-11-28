import React from "react";
import { Modal } from "./Modal";

export function WithdrawModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Withdraw" onClose={onClose} width="w-80">
      <p className="text-sm text-neutral-300">Withdrawals aren't available in this demo.</p>
      <p className="mt-2 text-xs text-neutral-500">
        Deposits here are simulated balances, not real funds, so there's nothing to send out. Use Convert to move
        value between your simulated balances instead.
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
