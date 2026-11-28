import React, { useState } from "react";
import {
  Home,
  CandlestickChart,
  Coins,
  Lock,
  PieChart,
  Gift,
  Layers,
  List,
  ScanSearch,
  LineChart,
  Calendar,
  Percent,
  ChevronDown,
  X,
} from "lucide-react";
import type { View } from "../lib/view";

function NavButton({
  icon: Icon,
  label,
  active,
  onClick,
  indent,
  depth = 1,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  onClick: () => void;
  indent?: boolean;
  depth?: 1 | 2;
}) {
  const padding = !indent ? "" : depth === 2 ? "pl-14" : "pl-9";
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${padding} ${
        active ? "bg-neutral-800 text-white" : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
      }`}
    >
      {Icon && <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />}
      <span className="truncate">{label}</span>
    </button>
  );
}

export function Sidebar({
  view,
  onNavigate,
  open,
  onClose,
}: {
  view: View;
  onNavigate: (view: View) => void;
  open?: boolean;
  onClose?: () => void;
}) {
  const [tradeOpen, setTradeOpen] = useState(true);
  const [futuresOpen, setFuturesOpen] = useState(view.kind === "trade" && view.market === "perp");
  const [toolsOpen, setToolsOpen] = useState(false);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <nav
        aria-label="Primary"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col gap-1 overflow-y-auto border-r border-neutral-800 bg-[#0b0e11] p-3 transition-transform duration-200 lg:static lg:z-auto lg:w-60 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
      <div className="mb-1 flex items-center justify-between lg:hidden">
        <span className="px-1 text-sm font-semibold text-neutral-300">Menu</span>
        <button
          onClick={onClose}
          aria-label="Close menu"
          className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <NavButton icon={Home} label="Home" active={view.kind === "home"} onClick={() => onNavigate({ kind: "home" })} />

      <button
        onClick={() => setTradeOpen((v) => !v)}
        className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        aria-expanded={tradeOpen}
      >
        <CandlestickChart className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
        <span className="flex-1 text-left truncate">Trade</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${tradeOpen ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {tradeOpen && (
        <>
          <NavButton
            icon={LineChart}
            label="Spot"
            indent
            active={view.kind === "trade" && view.market === "spot" && view.symbol !== "SPY"}
            onClick={() => onNavigate({ kind: "trade", market: "spot" })}
          />

          <button
            onClick={() => setFuturesOpen((v) => !v)}
            className="flex w-full items-center gap-3 rounded-md py-2 pl-9 pr-3 text-sm font-medium text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            aria-expanded={futuresOpen}
          >
            <span className="flex-1 text-left truncate">Futures</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${futuresOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {futuresOpen && (
            <>
              <NavButton
                label="All"
                indent
                depth={2}
                active={view.kind === "trade" && view.market === "perp" && (view.category ?? "all") === "all"}
                onClick={() => onNavigate({ kind: "trade", market: "perp", category: "all" })}
              />
              <NavButton
                label="Crypto"
                indent
                depth={2}
                active={view.kind === "trade" && view.market === "perp" && view.category === "crypto"}
                onClick={() => onNavigate({ kind: "trade", market: "perp", category: "crypto" })}
              />
              <NavButton
                label="TradFi"
                indent
                depth={2}
                active={view.kind === "trade" && view.market === "perp" && view.category === "tradfi"}
                onClick={() => onNavigate({ kind: "trade", market: "perp", category: "tradfi" })}
              />
            </>
          )}

          <NavButton
            icon={LineChart}
            label="Stocks"
            indent
            active={view.kind === "trade" && view.symbol === "SPY"}
            onClick={() => onNavigate({ kind: "trade", market: "spot", symbol: "SPY" })}
          />
        </>
      )}

      <NavButton icon={Coins} label="Lend" active={view.kind === "lend"} onClick={() => onNavigate({ kind: "lend" })} />
      <NavButton icon={Lock} label="BP" active={view.kind === "bp"} onClick={() => onNavigate({ kind: "bp" })} />

      <div className="my-2 border-t border-neutral-800" />

      <NavButton
        icon={PieChart}
        label="Portfolio"
        active={view.kind === "portfolio"}
        onClick={() => onNavigate({ kind: "portfolio" })}
      />
      <NavButton icon={Gift} label="Rewards" active={view.kind === "rewards"} onClick={() => onNavigate({ kind: "rewards" })} />

      <button
        onClick={() => setToolsOpen((v) => !v)}
        className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        aria-expanded={toolsOpen}
      >
        <Layers className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
        <span className="flex-1 text-left truncate">Tools</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${toolsOpen ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {toolsOpen && (
        <>
          <NavButton
            icon={List}
            label="Watchlists"
            indent
            active={view.kind === "watchlists"}
            onClick={() => onNavigate({ kind: "watchlists" })}
          />
          <NavButton
            icon={ScanSearch}
            label="Screener"
            indent
            active={view.kind === "screener"}
            onClick={() => onNavigate({ kind: "screener" })}
          />
          <NavButton
            icon={LineChart}
            label="Graphs"
            indent
            active={view.kind === "graphs"}
            onClick={() => onNavigate({ kind: "graphs" })}
          />
          <NavButton
            icon={Calendar}
            label="Calendar"
            indent
            active={view.kind === "calendar"}
            onClick={() => onNavigate({ kind: "calendar" })}
          />
          <NavButton
            icon={Percent}
            label="Rates"
            indent
            active={view.kind === "rates"}
            onClick={() => onNavigate({ kind: "rates" })}
          />
        </>
      )}
      </nav>
    </>
  );
}
