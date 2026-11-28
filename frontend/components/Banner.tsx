import React, { useState } from "react";
import { BadgeCheck, X } from "lucide-react";
import type { User } from "../lib/types";

export function Banner({ user, onDeposit }: { user: User | null; onDeposit: () => void }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || !user) return null;

  return (
    <div className="flex items-center gap-2 bg-emerald-950/60 border-b border-emerald-900 px-4 py-2 text-sm text-emerald-300">
      <BadgeCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate">
        You're verified.{" "}
        <button onClick={onDeposit} className="underline underline-offset-2 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded">
          Make your first deposit
        </button>{" "}
        to start trading · USDT balances earn 3.49% APY
      </span>
      <button
        onClick={() => setDismissed(true)}
        aria-label="Dismiss banner"
        className="ml-auto shrink-0 p-1.5 rounded hover:bg-emerald-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
