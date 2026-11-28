import React, { useMemo, useState } from "react";
import { Star } from "lucide-react";
import type { Instrument, User } from "../lib/types";
import { fmtPrice } from "../lib/format";
import { MultiLineChart } from "./MultiLineChart";
import { Sparkline } from "./Sparkline";
import { useCandleSeries } from "../hooks/useCandleSeries";

const TIMEFRAMES = ["1d", "1w", "1m", "YTD", "1y"];

function Ticker({ instrument }: { instrument: Instrument }) {
  const up = instrument.changePct >= 0;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className={`h-1.5 w-1.5 rounded-full ${up ? "bg-emerald-400" : "bg-red-400"}`} aria-hidden="true" />
      <span className="font-medium">{instrument.symbol}</span>
      <span className={up ? "text-emerald-400" : "text-red-400"}>
        {up ? "+" : ""}
        {instrument.changePct.toFixed(2)}%
      </span>
    </span>
  );
}

function PriceTicker({ instrument }: { instrument: Instrument }) {
  const up = instrument.changePct >= 0;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className="font-medium">{instrument.symbol.replace("/USDT", "")}</span>
      <span>${fmtPrice(instrument.last)}</span>
      <span className={up ? "text-emerald-400" : "text-red-400"}>
        {up ? "+" : ""}
        {instrument.changePct.toFixed(2)}%
      </span>
    </span>
  );
}

function MoverCard({
  instrument,
  closes,
  onSelect,
}: {
  instrument: Instrument;
  closes: number[];
  onSelect: () => void;
}) {
  const up = instrument.changePct >= 0;
  return (
    <button
      onClick={onSelect}
      className="flex w-44 shrink-0 flex-col gap-2 rounded-lg border border-neutral-800 p-3 text-left hover:border-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-800 text-xs font-semibold">
          {instrument.name.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{instrument.name}</div>
          <div className="truncate text-xs text-neutral-500">{instrument.symbol}</div>
        </div>
      </div>
      <div className="text-sm font-medium">${fmtPrice(instrument.last)}</div>
      <span
        className={`inline-flex w-fit items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium ${up ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}
      >
        {up ? "+" : ""}
        {instrument.changePct.toFixed(2)}%
      </span>
      <div className="h-10">
        <Sparkline points={closes} color={up ? "#0ecb81" : "#f6465d"} />
      </div>
    </button>
  );
}

export function HomeView({
  instruments,
  favorites,
  user,
  onSelectPair,
  onToggleFavorite,
  onNavigateLend,
}: {
  instruments: Instrument[];
  favorites: string[];
  user: User | null;
  onSelectPair: (symbol: string) => void;
  onToggleFavorite: (symbol: string) => void;
  onNavigateLend: () => void;
}) {
  const [moversTab, setMoversTab] = useState<"gainers" | "losers">("losers");
  const [showMoreFavorites, setShowMoreFavorites] = useState(false);

  const bySymbol = useMemo(() => Object.fromEntries(instruments.map((i) => [i.symbol, i])), [instruments]);
  const cryptoInstruments = instruments.filter((i) => i.category === "crypto" && i.symbol !== "USDT/USD");

  const movers = useMemo(() => {
    const sorted = [...cryptoInstruments].sort((a, b) =>
      moversTab === "gainers" ? b.changePct - a.changePct : a.changePct - b.changePct
    );
    return sorted.slice(0, 6);
  }, [cryptoInstruments, moversTab]);

  const headlineSymbols = ["SPY", "QQQ", "BTC/USDT"];
  const { series: headlineSeries } = useCandleSeries(headlineSymbols, 180);
  const chartSeries = headlineSymbols
    .filter((s) => bySymbol[s])
    .map((s, i) => {
      const closes = headlineSeries[s] ?? [];
      const base = closes[0] ?? 1;
      const pct = closes.map((c) => ((c - base) / base) * 100);
      return { label: s, color: ["#ffffff", "#9ca3af", "#f0b90b"][i]!, points: pct };
    });

  const { series: moverSeries } = useCandleSeries(
    movers.map((m) => m.symbol),
    30
  );

  const secondRowSymbols = ["ACWI", "GOLD", "OIL", "ETH/USDT", "SOL/USDT"];
  const bestLendAsset = [...cryptoInstruments].sort((a, b) => b.lendApy - a.lendApy)[0];

  const favoriteInstruments = favorites.map((s) => bySymbol[s]).filter((i): i is Instrument => !!i);
  const visibleFavorites = showMoreFavorites ? favoriteInstruments : favoriteInstruments.slice(0, 5);

  const today = new Date();
  const isWeekend = today.getDay() === 0 || today.getDay() === 6;

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="text-sm text-neutral-400">
              {today.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })} ·
            </span>
            {isWeekend && (
              <span className="rounded-full bg-violet-500/20 text-violet-300 text-xs font-medium px-2.5 py-1">
                Weekend Market
              </span>
            )}
            <div className="flex items-center gap-4">
              {headlineSymbols.map((s) => bySymbol[s] && <Ticker key={s} instrument={bySymbol[s]!} />)}
            </div>
            <div className="ml-auto flex gap-1">
              {TIMEFRAMES.map((tf, i) => (
                <button
                  key={tf}
                  disabled={i > 0}
                  title={i > 0 ? "This demo only keeps 24h of history" : undefined}
                  className={`rounded px-2 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    i === 0 ? "bg-neutral-800 text-white" : "text-neutral-700 cursor-not-allowed"
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-6 mb-4">
            <div>
              <h1 className="text-xl font-semibold leading-snug mb-2">
                Simulated markets move with the crowd, all weekend long
              </h1>
              <p className="text-sm text-neutral-400 mb-2">
                Every price on this page comes from this server's own simulated matching engine — a continuous random
                walk seeded per market, not a live feed. It updates every second so the dashboard always has
                something moving to look at.
              </p>
              <button
                onClick={() => onSelectPair("BTC/USDT")}
                className="text-sm text-emerald-400 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
              >
                Go to BTC/USDT →
              </button>
            </div>
            <div className="h-56">
              <MultiLineChart series={chartSeries} />
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 pb-4 border-b border-neutral-800">
            {secondRowSymbols.map((s) => bySymbol[s] && <PriceTicker key={s} instrument={bySymbol[s]!} />)}
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">Movers</h2>
              <div className="flex rounded-md border border-neutral-800 overflow-hidden text-sm">
                <button
                  onClick={() => setMoversTab("gainers")}
                  className={`px-3 py-1.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${moversTab === "gainers" ? "bg-neutral-800 text-white" : "text-neutral-500"}`}
                >
                  Gainers
                </button>
                <button
                  onClick={() => setMoversTab("losers")}
                  className={`px-3 py-1.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${moversTab === "losers" ? "bg-neutral-800 text-white" : "text-neutral-500"}`}
                >
                  Losers
                </button>
              </div>
            </div>
            {movers.length === 0 ? (
              <p className="text-sm text-neutral-500">No market data yet.</p>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {movers.map((m) => (
                  <MoverCard key={m.symbol} instrument={m} closes={moverSeries[m.symbol] ?? []} onSelect={() => onSelectPair(m.symbol)} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {bestLendAsset && (
            <div className="rounded-xl bg-gradient-to-b from-emerald-950 to-[#0b0e11] border border-emerald-900 p-5">
              <h2 className="text-lg font-semibold mb-1">
                Earn <span className="text-emerald-400">{bestLendAsset.lendApy.toFixed(2)}%</span> APY on Your{" "}
                {bestLendAsset.symbol.split("/")[0]} Balance
              </h2>
              <p className="text-sm text-neutral-400 mb-4">
                Lend {bestLendAsset.symbol.split("/")[0]} to earn yield on idle balances, continuously accrued.
              </p>
              <button
                onClick={onNavigateLend}
                className="w-full rounded-full bg-white hover:bg-neutral-200 text-black py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                Lend {bestLendAsset.symbol.split("/")[0]}
              </button>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-medium text-neutral-400">Favorites</h2>
            </div>
            {!user ? (
              <p className="text-sm text-neutral-500">Sign in to star markets and see them here.</p>
            ) : favoriteInstruments.length === 0 ? (
              <div className="rounded-lg border border-neutral-800 p-4 text-center">
                <p className="text-sm text-neutral-300">No favorites yet</p>
                <p className="mt-1 text-xs text-neutral-500">
                  Star a market from the Trade page to pin it here.
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-lg border border-neutral-800 divide-y divide-neutral-800">
                  {visibleFavorites.map((f) => (
                    <div key={f.symbol} className="flex items-center justify-between px-3 py-2.5 text-sm">
                      <button
                        onClick={() => onSelectPair(f.symbol)}
                        className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-neutral-800 text-[10px] font-semibold">
                          {f.name.slice(0, 1)}
                        </span>
                        <span className="font-medium">{f.symbol}</span>
                      </button>
                      <div className="flex items-center gap-2">
                        <span>${fmtPrice(f.last)}</span>
                        <span className={f.changePct >= 0 ? "text-emerald-400" : "text-red-400"}>
                          {f.changePct >= 0 ? "+" : ""}
                          {f.changePct.toFixed(2)}%
                        </span>
                        <button
                          onClick={() => onToggleFavorite(f.symbol)}
                          aria-label={`Remove ${f.symbol} from favorites`}
                          className="p-1 rounded hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                        >
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {favoriteInstruments.length > 5 && (
                  <button
                    onClick={() => setShowMoreFavorites((v) => !v)}
                    className="mt-2 text-xs text-neutral-500 hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
                  >
                    {showMoreFavorites ? "Show less" : `Show ${favoriteInstruments.length - 5} more`}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
