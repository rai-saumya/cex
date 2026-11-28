import React, { useMemo, useState } from "react";
import { Bell, Plus, ArrowUp, ArrowLeftRight, Search, Menu } from "lucide-react";
import type { Instrument, User } from "../lib/types";
import { displayName } from "../lib/format";

export function TopBar({
  instruments,
  user,
  onSelectSymbol,
  onDeposit,
  onWithdraw,
  onConvert,
  onSignIn,
  onLogout,
  onMenuClick,
}: {
  instruments: Instrument[];
  user: User | null;
  onSelectSymbol: (symbol: string) => void;
  onDeposit: () => void;
  onWithdraw: () => void;
  onConvert: () => void;
  onSignIn: () => void;
  onLogout: () => void;
  onMenuClick: () => void;
}) {
  const [query, setQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.trim().toLowerCase();
    return instruments.filter((i) => i.symbol.toLowerCase().includes(q) || i.name.toLowerCase().includes(q)).slice(0, 8);
  }, [query, instruments]);

  function selectResult(symbol: string) {
    onSelectSymbol(symbol);
    setQuery("");
    setShowResults(false);
  }

  return (
    <header className="grid grid-cols-[auto_1fr_auto] items-center gap-2 px-3 py-3 sm:gap-4 sm:px-4 border-b border-neutral-800 bg-[#0b0e11]">
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <button
          onClick={onMenuClick}
          aria-label="Open menu"
          className="rounded-md p-1.5 text-neutral-300 hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <a href="#" onClick={(e) => e.preventDefault()} className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500 text-black font-bold text-sm">
            C
          </span>
          <span className="hidden font-bold text-white sm:inline">CEX</span>
        </a>
      </div>

      <div className="relative mx-auto w-full min-w-0 max-w-xl">
        <label htmlFor="market-search" className="sr-only">
          Search markets, stocks, and more
        </label>
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" aria-hidden="true" />
        <input
          id="market-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
          onBlur={() => setTimeout(() => setShowResults(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) selectResult(results[0].symbol);
            if (e.key === "Escape") setShowResults(false);
          }}
          placeholder="Search markets, stocks, and more"
          className="w-full rounded-full bg-neutral-900 border border-neutral-800 pl-9 pr-4 py-2 text-sm placeholder:text-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        />
        {showResults && results.length > 0 && (
          <ul className="absolute z-20 mt-1 w-full rounded-md border border-neutral-800 bg-[#14171c] shadow-lg overflow-hidden">
            {results.map((r) => (
              <li key={r.symbol}>
                <button
                  onMouseDown={() => selectResult(r.symbol)}
                  className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
                >
                  <span>
                    <span className="font-medium">{r.symbol}</span>{" "}
                    <span className="text-neutral-500">{r.name}</span>
                  </span>
                  <span className={r.changePct >= 0 ? "text-emerald-400" : "text-red-400"}>
                    {r.changePct >= 0 ? "+" : ""}
                    {r.changePct.toFixed(2)}%
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button
          onClick={onDeposit}
          aria-label="Deposit"
          className="flex items-center gap-1.5 rounded-full bg-white hover:bg-neutral-200 text-black px-2.5 sm:px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e11]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Deposit</span>
        </button>
        <button
          onClick={onWithdraw}
          aria-label="Withdraw"
          className="hidden sm:flex items-center gap-1.5 rounded-full border border-neutral-700 hover:bg-neutral-900 px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
          Withdraw
        </button>
        <button
          onClick={onConvert}
          aria-label="Convert"
          className="hidden sm:flex items-center gap-1.5 rounded-full border border-neutral-700 hover:bg-neutral-900 px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          Convert
        </button>

        <div className="relative">
          <button
            onClick={() => setAlertsOpen((v) => !v)}
            aria-label="Notifications"
            className="p-2.5 rounded-full hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
          </button>
          {alertsOpen && (
            <div
              role="dialog"
              aria-label="Notifications"
              className="absolute right-0 mt-2 w-64 rounded-md border border-neutral-800 bg-[#14171c] p-4 text-sm shadow-lg z-20"
            >
              <p className="font-medium mb-1">All caught up</p>
              <p className="text-neutral-500 text-xs">No new alerts.</p>
            </div>
          )}
        </div>

        {user ? (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-800 font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              {displayName(user).slice(0, 1).toUpperCase()}
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-48 rounded-md border border-neutral-800 bg-[#14171c] py-1 text-sm shadow-lg z-20"
              >
                <div className="px-3 py-2 text-neutral-500 truncate border-b border-neutral-800">
                  {displayName(user)}
                </div>
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onWithdraw();
                  }}
                  className="flex w-full items-center gap-2 text-left px-3 py-2 hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 sm:hidden"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  Withdraw
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onConvert();
                  }}
                  className="flex w-full items-center gap-2 text-left px-3 py-2 hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 sm:hidden"
                >
                  <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  Convert
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={onSignIn}
            className="rounded-full bg-emerald-500 hover:bg-emerald-400 text-black px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e11]"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
