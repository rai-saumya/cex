import React, { useState } from "react";
import { PositionsPanel } from "./PositionsPanel";
import { fmt, fmtPrice } from "../lib/format";
import type { Balance, ClosedPerpPosition, OrderRecord, PerpPosition, User } from "../lib/types";

const TABS = [
  "Balances",
  "Positions",
  "Open Orders",
  "Borrows",
  "TWAP",
  "Fill History",
  "Order History",
  "Position History",
  "Funding History",
] as const;

type Tab = (typeof TABS)[number];

export function BottomPanel({
  user,
  balances,
  positions,
  onPositionsChanged,
  orders,
  ordersLoading,
  closedPositions,
  closedLoading,
}: {
  user: User | null;
  balances: Balance[];
  positions: PerpPosition[];
  onPositionsChanged: () => void;
  orders: OrderRecord[];
  ordersLoading: boolean;
  closedPositions: ClosedPerpPosition[];
  closedLoading: boolean;
}) {
  const [tab, setTab] = useState<Tab>("Balances");

  return (
    <div className="flex h-56 shrink-0 flex-col bg-[#0b0e11] lg:h-64">
      <div className="flex gap-4 overflow-x-auto border-b border-neutral-800 px-4 py-2 text-sm shrink-0">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`shrink-0 whitespace-nowrap rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              tab === t ? "font-medium text-white" : "text-neutral-500 hover:text-neutral-300"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {!user ? (
          <EmptyState text="Sign in to see your account activity." />
        ) : tab === "Balances" ? (
          <BalancesTable balances={balances} />
        ) : tab === "Positions" ? (
          <PositionsPanel positions={positions} onChanged={onPositionsChanged} />
        ) : tab === "Open Orders" ? (
          <EmptyState text="No open orders — orders fill instantly against this simulated market." />
        ) : tab === "Borrows" ? (
          <EmptyState text="Borrowing isn't available in this demo yet." />
        ) : tab === "TWAP" ? (
          <EmptyState text="TWAP orders aren't available in this demo yet." />
        ) : tab === "Fill History" || tab === "Order History" ? (
          <OrdersTable orders={orders} loading={ordersLoading} />
        ) : tab === "Position History" ? (
          <ClosedPositionsTable positions={closedPositions} loading={closedLoading} />
        ) : (
          <EmptyState text="Funding payments aren't available in this demo yet." />
        )}
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="px-3 py-6 text-center text-sm text-neutral-500">{text}</p>;
}

function LoadingRows() {
  return (
    <div className="flex flex-col gap-2 p-3">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="h-10 rounded bg-neutral-900 animate-pulse" />
      ))}
    </div>
  );
}

function BalancesTable({ balances }: { balances: Balance[] }) {
  if (balances.length === 0) {
    return <EmptyState text="No balances yet. Deposit to get started." />;
  }
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-neutral-500">
          <th className="px-3 py-2 font-normal">Asset</th>
          <th className="px-3 py-2 font-normal">Amount</th>
          <th className="px-3 py-2 font-normal text-right">Value (USD)</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-800">
        {balances.map((b) => (
          <tr key={b.asset}>
            <td className="px-3 py-2 font-medium">{b.asset}</td>
            <td className="px-3 py-2">{fmt(b.amount, 6)}</td>
            <td className="px-3 py-2 text-right">${fmt(b.valueUsd)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function OrdersTable({ orders, loading }: { orders: OrderRecord[]; loading?: boolean }) {
  if (loading) return <LoadingRows />;
  if (orders.length === 0) {
    return <EmptyState text="No orders yet. Place a trade to see it here." />;
  }
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-neutral-500">
          <th className="px-3 py-2 font-normal">Pair</th>
          <th className="px-3 py-2 font-normal">Side</th>
          <th className="px-3 py-2 font-normal text-right">Price</th>
          <th className="px-3 py-2 font-normal text-right">Size</th>
          <th className="px-3 py-2 font-normal">Status</th>
          <th className="px-3 py-2 font-normal text-right">Time</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-800">
        {orders.map((o) => (
          <tr key={o.id}>
            <td className="px-3 py-2 font-medium">{o.pair}</td>
            <td className={`px-3 py-2 ${o.side === "buy" ? "text-emerald-400" : "text-red-400"}`}>{o.side}</td>
            <td className="px-3 py-2 text-right">{fmtPrice(o.price)}</td>
            <td className="px-3 py-2 text-right">{fmt(o.size, 6)}</td>
            <td className="px-3 py-2 capitalize text-neutral-400">{o.status}</td>
            <td className="px-3 py-2 text-right text-neutral-500">{new Date(o.time).toLocaleString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ClosedPositionsTable({ positions, loading }: { positions: ClosedPerpPosition[]; loading?: boolean }) {
  if (loading) return <LoadingRows />;
  if (positions.length === 0) {
    return <EmptyState text="No closed positions yet." />;
  }
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-neutral-500">
          <th className="px-3 py-2 font-normal">Pair</th>
          <th className="px-3 py-2 font-normal">Side</th>
          <th className="px-3 py-2 font-normal text-right">Entry</th>
          <th className="px-3 py-2 font-normal text-right">Exit</th>
          <th className="px-3 py-2 font-normal text-right">PnL</th>
          <th className="px-3 py-2 font-normal text-right">Closed</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-800">
        {positions.map((p) => (
          <tr key={p.id}>
            <td className="px-3 py-2 font-medium">{p.pair}</td>
            <td className={`px-3 py-2 ${p.side === "long" ? "text-emerald-400" : "text-red-400"}`}>
              {p.side} {p.leverage}x
            </td>
            <td className="px-3 py-2 text-right">{fmtPrice(p.entry_price)}</td>
            <td className="px-3 py-2 text-right">{p.exit_price != null ? fmtPrice(p.exit_price) : "—"}</td>
            <td className={`px-3 py-2 text-right ${(p.pnl ?? 0) >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {p.pnl != null ? `${p.pnl >= 0 ? "+" : ""}${fmt(p.pnl)} USDT` : "—"}
            </td>
            <td className="px-3 py-2 text-right text-neutral-500">
              {p.closed_at ? new Date(p.closed_at).toLocaleString() : "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
