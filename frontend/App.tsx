import React, { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { Banner } from "./components/Banner";
import { AuthModal } from "./components/AuthModal";
import { DepositModal } from "./components/DepositModal";
import { WithdrawModal } from "./components/WithdrawModal";
import { ConvertModal } from "./components/ConvertModal";
import { HomeView } from "./components/HomeView";
import { TradeView } from "./components/TradeView";
import { LendView } from "./components/LendView";
import { PortfolioView } from "./components/PortfolioView";
import { PlaceholderView } from "./components/PlaceholderView";
import { BPView } from "./components/BPView";
import { RewardsView } from "./components/RewardsView";
import { WatchlistsView } from "./components/WatchlistsView";
import { ScreenerView } from "./components/ScreenerView";
import { GraphsView } from "./components/GraphsView";
import { CalendarView } from "./components/CalendarView";
import { RatesView } from "./components/RatesView";
import { useAuth } from "./hooks/useAuth";
import { useInstruments } from "./hooks/useInstruments";
import { usePortfolio } from "./hooks/usePortfolio";
import { useFavorites } from "./hooks/useFavorites";
import type { View } from "./lib/view";

const DEFAULT_PAIR = "BTC/USDT";

export function App() {
  const { user, setUser, logout } = useAuth();
  const { instruments } = useInstruments();
  const { portfolio, refresh: refreshPortfolio } = usePortfolio(user);
  const { favorites, toggle: toggleFavorite } = useFavorites(user);

  const [view, setView] = useState<View>({ kind: "home" });
  const [showAuth, setShowAuth] = useState(false);
  const [showDeposit, setShowDeposit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [showConvert, setShowConvert] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function requireAuth() {
    setShowAuth(true);
  }

  function navigate(next: View) {
    setView(next);
    setSidebarOpen(false);
  }

  function selectSymbol(symbol: string) {
    navigate({ kind: "trade", market: "spot", symbol });
  }

  const pair = view.kind === "trade" ? view.symbol ?? DEFAULT_PAIR : DEFAULT_PAIR;

  return (
    <div className="flex h-screen flex-col bg-[#0b0e11] text-neutral-100">
      <Banner user={user} onDeposit={() => (user ? setShowDeposit(true) : requireAuth())} />
      <TopBar
        instruments={instruments}
        user={user}
        onSelectSymbol={selectSymbol}
        onDeposit={() => (user ? setShowDeposit(true) : requireAuth())}
        onWithdraw={() => (user ? setShowWithdraw(true) : requireAuth())}
        onConvert={() => (user ? setShowConvert(true) : requireAuth())}
        onSignIn={() => setShowAuth(true)}
        onLogout={logout}
        onMenuClick={() => setSidebarOpen(true)}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar view={view} onNavigate={navigate} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {view.kind === "home" && (
          <HomeView
            instruments={instruments}
            favorites={favorites}
            user={user}
            onSelectPair={selectSymbol}
            onToggleFavorite={(symbol) => (user ? toggleFavorite(symbol) : requireAuth())}
            onNavigateLend={() => setView({ kind: "lend" })}
          />
        )}

        {view.kind === "trade" && (
          <TradeView
            instruments={instruments}
            favorites={favorites}
            pair={pair}
            market={view.market}
            category={view.category}
            onSelectPair={(symbol) => setView({ kind: "trade", market: view.market, symbol, category: view.category })}
            onToggleFavorite={(symbol) => (user ? toggleFavorite(symbol) : requireAuth())}
            user={user}
            portfolio={portfolio}
            refreshPortfolio={refreshPortfolio}
            onRequireAuth={requireAuth}
          />
        )}

        {view.kind === "portfolio" && <PortfolioView user={user} onDeposit={() => setShowDeposit(true)} />}

        {view.kind === "lend" && <LendView user={user} />}

        {view.kind === "bp" && <BPView user={user} />}

        {view.kind === "rewards" && <RewardsView user={user} />}

        {view.kind === "watchlists" && (
          <WatchlistsView instruments={instruments} user={user} onSelectPair={selectSymbol} />
        )}

        {view.kind === "screener" && <ScreenerView instruments={instruments} onSelectPair={selectSymbol} />}

        {view.kind === "graphs" && <GraphsView instruments={instruments} />}

        {view.kind === "calendar" && <CalendarView />}

        {view.kind === "rates" && <RatesView />}

        {view.kind === "placeholder" && <PlaceholderView title={view.title} />}
      </div>

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onAuthed={(u) => {
            setUser(u);
            setShowAuth(false);
          }}
        />
      )}

      {showDeposit && (
        <DepositModal
          onClose={() => setShowDeposit(false)}
          onDeposited={() => {
            refreshPortfolio();
          }}
        />
      )}

      {showWithdraw && <WithdrawModal onClose={() => setShowWithdraw(false)} />}

      {showConvert && (
        <ConvertModal
          balances={portfolio?.balances ?? []}
          onClose={() => setShowConvert(false)}
          onConverted={refreshPortfolio}
        />
      )}
    </div>
  );
}
