import React, { useEffect, useState } from "react";
import { Star, Plus, SlidersHorizontal, ChevronDown, Zap } from "lucide-react";
import { useMarket } from "../hooks/useMarket";
import { useStats } from "../hooks/useStats";
import { usePerpPositions } from "../hooks/usePerpPositions";
import { useOrderHistory, usePerpHistory } from "../hooks/useHistory";
import { CandleChart } from "./CandleChart";
import { OrderBook } from "./OrderBook";
import { TradeHistory } from "./TradeHistory";
import { OrderForm } from "./OrderForm";
import { PerpModal } from "./PerpModal";
import { PositionsPanel } from "./PositionsPanel";
import { BottomPanel } from "./BottomPanel";
import { fmt, fmtCompact, fmtPrice } from "../lib/format";
import type { Instrument, Portfolio, User } from "../lib/types";

const DEFAULT_TIMEFRAME = { label: "1h", limit: 60 };

function secondsToNextHour() {
  const now = new Date();
  const next = new Date(now);
  next.setMinutes(60, 0, 0);
  return Math.max(0, Math.round((next.getTime() - now.getTime()) / 1000));
}

function formatCountdown(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function useCountdownToNextHour() {
  const [remaining, setRemaining] = useState(secondsToNextHour);
  useEffect(() => {
    const id = setInterval(() => setRemaining(secondsToNextHour()), 1000);
    return () => clearInterval(id);
  }, []);
  return remaining;
}

const ASSET_COLORS: Record<string, string> = {
  BTC: "bg-orange-500",
  ETH: "bg-indigo-400",
  SOL: "bg-slate-600",
  AAVE: "bg-teal-600",
  POL: "bg-violet-500",
  LINK: "bg-blue-600",
  PEPE: "bg-green-600",
  SHIB: "bg-orange-600",
  USDT: "bg-teal-500",
  SPY: "bg-blue-500",
  QQQ: "bg-purple-500",
};

function assetColor(symbol: string) {
  return ASSET_COLORS[symbol.split("/")[0]!] ?? "bg-neutral-700";
}

export function TradeView({
  instruments,
  favorites,
  pair,
  market,
  category,
  onSelectPair,
  onToggleFavorite,
  user,
  portfolio,
  refreshPortfolio,
  onRequireAuth,
}: {
  instruments: Instrument[];
  favorites: string[];
  pair: string;
  market?: "spot" | "perp";
  category?: "all" | "crypto" | "tradfi";
  onSelectPair: (symbol: string) => void;
  onToggleFavorite: (symbol: string) => void;
  user: User | null;
  portfolio: Portfolio | null;
  refreshPortfolio: () => void;
  onRequireAuth: () => void;
}) {
  const [panelTab, setPanelTab] = useState<"book" | "trades">("book");
  const [showPerpModal, setShowPerpModal] = useState(false);
  const [leverage, setLeverage] = useState(5);

  const { candles, trades, book, mid, loading, error } = useMarket(pair, DEFAULT_TIMEFRAME.limit);
  const stats = useStats(pair);
  const { positions, refresh: refreshPositions } = usePerpPositions(user);
  const { orders, loading: ordersLoading, refresh: refreshOrders } = useOrderHistory(user);
  const { positions: closedPositions, loading: closedLoading, refresh: refreshClosedPositions } = usePerpHistory(user);

  function handlePositionsChanged() {
    refreshPositions();
    refreshPortfolio();
    refreshClosedPositions();
  }

  const instrumentBySymbol = new Map(instruments.map((i) => [i.symbol, i]));
  const matchesCategory = (symbol: string) =>
    market !== "perp" || !category || category === "all" || instrumentBySymbol.get(symbol)?.perpGroup === category;

  const tradableSymbols = instruments.filter((i) => i.tradable && matchesCategory(i.symbol)).map((i) => i.symbol);
  const tabSymbols = Array.from(new Set([...favorites.filter(matchesCategory), ...tradableSymbols])).slice(0, 10);

  useEffect(() => {
    if (tabSymbols.length > 0 && !tabSymbols.includes(pair)) {
      onSelectPair(tabSymbols[0]!);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market, category, pair, tabSymbols.join(",")]);
  const [base, quote] = pair.split("/");
  const isFavorite = favorites.includes(pair);
  const pairPositions = positions.filter((p) => p.pair === pair);
  const current = instrumentBySymbol.get(pair);
  const quoteInstrument = instruments.find((i) => i.symbol.split("/")[0] === quote);
  const interestCountdown = useCountdownToNextHour();

  const bestBid = book.bids[0]?.price ?? mid;
  const bestAsk = book.asks[0]?.price ?? mid;
  const changeAbs = stats ? stats.last - stats.open : 0;

  if (error) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-12 text-center">
        <p className="text-sm font-medium text-red-400">Couldn't load this market</p>
        <p className="text-xs text-neutral-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 min-h-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <div className="flex w-full flex-1 min-w-0 flex-col overflow-visible lg:overflow-hidden">
      <div className="mx-3 mt-3 flex items-center gap-4 overflow-x-auto rounded-xl bg-neutral-900 px-3 py-2.5">
        {tabSymbols.map((symbol) => {
          const inst = instrumentBySymbol.get(symbol);
          return (
            <button
              key={symbol}
              onClick={() => onSelectPair(symbol)}
              className={`flex shrink-0 items-center gap-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded ${
                symbol === pair ? "text-white" : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white ${assetColor(symbol)}`}>
                {(inst?.name ?? symbol).slice(0, 1)}
              </span>
              {symbol}
            </button>
          );
        })}

        <div className="ml-auto flex shrink-0 items-center gap-1 pl-2">
          <button
            aria-label="Add market"
            title="Add market"
            className="rounded p-1.5 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            aria-label="Customize tabs"
            title="Customize tabs"
            className="rounded p-1.5 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mx-3 mb-3 mt-2 flex flex-wrap items-center gap-x-8 gap-y-2 rounded-xl bg-neutral-900 px-4 py-3 text-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleFavorite(pair)}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `Remove ${pair} from favorites` : `Add ${pair} to favorites`}
            className="p-1 rounded hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Star className={`h-4 w-4 ${isFavorite ? "fill-amber-400 text-amber-400" : "text-neutral-500"}`} aria-hidden="true" />
          </button>
          <span className="text-lg font-semibold">{pair}</span>
          <button
            onClick={() => setShowPerpModal(true)}
            className="flex items-center gap-1 rounded-md bg-neutral-800 px-2 py-1 text-xs font-medium text-neutral-300 hover:bg-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            {leverage}x
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        <span className={`text-lg font-semibold ${(stats?.changePct ?? 0) >= 0 ? "text-emerald-400" : "text-red-400"}`}>
          {fmtPrice(mid)}
        </span>

        {stats && (
          <>
            <Stat
              label="24H Change"
              value={`${changeAbs >= 0 ? "+" : ""}${fmtPrice(changeAbs)} ${stats.changePct >= 0 ? "+" : ""}${fmt(stats.changePct, 2)}%`}
              color={stats.changePct >= 0 ? "text-emerald-400" : "text-red-400"}
            />
            <Stat label="24H High" value={fmtPrice(stats.high)} />
            <Stat label="24H Low" value={fmtPrice(stats.low)} />
            <Stat label={`24H Volume (${quote})`} value={fmtCompact(stats.volume)} />
          </>
        )}

        {current && (
          <>
            <RateStat
              label={`Lend APY (${base} / ${quote})`}
              primary={current.lendApy}
              secondary={quoteInstrument?.lendApy}
              color="text-emerald-400"
              withIcon
            />
            <RateStat
              label={`Borrow APY (${base} / ${quote})`}
              primary={current.borrowApy}
              secondary={quoteInstrument?.borrowApy}
              color="text-red-400"
            />
            <Stat label="Interest Countdown" value={formatCountdown(interestCountdown)} />
          </>
        )}
      </div>

      <div className="flex flex-col overflow-visible lg:flex-1 lg:min-h-0 lg:flex-row lg:overflow-hidden">
        <section className="flex h-[360px] w-full shrink-0 flex-col overflow-hidden p-4 lg:h-auto lg:flex-1 lg:min-w-0">
          <div className="min-h-0 flex-1">
            <CandleChart candles={candles} loading={loading} label={`${pair} · ${DEFAULT_TIMEFRAME.label}`} />
          </div>
          {pairPositions.length > 0 && (
            <div className="mt-4 shrink-0 max-h-48 overflow-y-auto">
              <h2 className="text-sm text-neutral-500 mb-2">Your Positions</h2>
              <div className="rounded-lg border border-neutral-800">
                <PositionsPanel positions={pairPositions} onChanged={handlePositionsChanged} />
              </div>
            </div>
          )}
        </section>

        <section className="flex h-[420px] w-full shrink-0 flex-col overflow-hidden lg:h-auto lg:w-80">
          <div className="flex gap-4 border-b border-neutral-800 px-3 py-2 text-sm shrink-0">
            <button
              onClick={() => setPanelTab("book")}
              className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded ${panelTab === "book" ? "text-white font-medium" : "text-neutral-500"}`}
            >
              Book
            </button>
            <button
              onClick={() => setPanelTab("trades")}
              className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded ${panelTab === "trades" ? "text-white font-medium" : "text-neutral-500"}`}
            >
              Trades
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {panelTab === "book" ? (
              <OrderBook mid={mid} book={book} base={base!} quote={quote!} loading={loading} />
            ) : (
              <TradeHistory trades={trades} loading={loading} />
            )}
          </div>
        </section>
      </div>
      </div>

      <section className="w-full shrink-0 lg:w-[300px] lg:overflow-y-auto">
        <OrderForm
          pair={pair}
          base={base!}
          quote={quote!}
          mid={mid}
          bestBid={bestBid}
          bestAsk={bestAsk}
          user={user}
          portfolio={portfolio}
          onRequireAuth={onRequireAuth}
          onFilled={() => {
            refreshPortfolio();
            refreshOrders();
          }}
          onOpenMargin={() => setShowPerpModal(true)}
        />
      </section>
      </div>

      <BottomPanel
        user={user}
        balances={portfolio?.balances ?? []}
        positions={positions}
        onPositionsChanged={handlePositionsChanged}
        orders={orders}
        ordersLoading={ordersLoading}
        closedPositions={closedPositions}
        closedLoading={closedLoading}
      />

      {showPerpModal && (
        <PerpModal
          pair={pair}
          base={base!}
          mid={mid}
          user={user}
          leverage={leverage}
          onLeverageChange={setLeverage}
          onClose={() => setShowPerpModal(false)}
          onOpened={() => {
            refreshPositions();
            refreshPortfolio();
          }}
          onRequireAuth={onRequireAuth}
        />
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  color,
  icon: Icon,
}: {
  label: string;
  value: string;
  color?: string;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] text-neutral-500">{label}</span>
      <span className={`flex items-center gap-1 font-medium ${color ?? ""}`}>
        {value}
        {Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
      </span>
    </div>
  );
}

function RateStat({
  label,
  primary,
  secondary,
  color,
  withIcon,
}: {
  label: string;
  primary: number;
  secondary?: number;
  color: string;
  withIcon?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] text-neutral-500">{label}</span>
      <span className={`flex items-center gap-1 font-medium ${color}`}>
        {primary.toFixed(2)}%
        {withIcon && <Zap className="h-3 w-3" aria-hidden="true" />}
        {secondary !== undefined && (
          <>
            <span>/</span>
            {secondary.toFixed(2)}%{withIcon && <Zap className="h-3 w-3" aria-hidden="true" />}
          </>
        )}
      </span>
    </div>
  );
}
