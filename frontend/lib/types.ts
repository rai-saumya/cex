export type Category = "crypto" | "index" | "stock" | "commodity";
export type PerpGroup = "crypto" | "tradfi";

export type Instrument = {
  symbol: string;
  name: string;
  category: Category;
  tradable: boolean;
  perpGroup: PerpGroup;
  lendApy: number;
  borrowApy: number;
  last: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  changePct: number;
};

export type OrderRow = { price: number; size: number; total: number };
export type Trade = { id: number; pair: string; price: number; size: number; side: "buy" | "sell"; time: number };
export type Candle = { open: number; high: number; low: number; close: number; volume: number; time: number };

export type User = {
  id: number;
  email: string | null;
  wallet_address: string | null;
  wallet_chain: "evm" | "solana" | null;
  created_at: number;
};

export type Balance = { asset: string; amount: number; valueUsd: number };
export type Portfolio = { balances: Balance[]; totalValueUsd: number };

export type LendCatalogEntry = { asset: string; apy: number };
export type LendPosition = { asset: string; principal: number; apy: number; since: number };

export type PointsEntry = { id: number; amount: number; reason: string; created_at: number };
export type EarnRules = {
  tradeUsd: { perUsd: number; points: number; label: string };
  deposit: { perUsd: number; points: number; label: string };
  lend: { flat: number; label: string };
  perpOpen: { flat: number; label: string };
};
export type PointsState = { balance: number; history: PointsEntry[]; rules: EarnRules };

export type Reward = { id: string; title: string; description: string; cost: number; creditUsd: number };
export type RewardsState = { catalog: Reward[]; pointsBalance: number; history: PointsEntry[] };

export type Watchlist = { id: number; name: string; symbols: string[] };

export type DaySummary = {
  date: string;
  topMover: { symbol: string; changePct: number } | null;
  totalVolume: number;
  instrumentsActive: number;
};

export type RateEntry = { symbol: string; name: string; category: Category; lendApy: number; borrowApy: number };

export type PerpPosition = {
  id: number;
  pair: string;
  side: "long" | "short";
  size: number;
  leverage: number;
  entry_price: number;
  margin: number;
  status: "open" | "closed";
  markPrice: number;
  unrealizedPnl: number;
};

export type ClosedPerpPosition = {
  id: number;
  pair: string;
  side: "long" | "short";
  size: number;
  leverage: number;
  entry_price: number;
  margin: number;
  status: "closed";
  exit_price: number | null;
  pnl: number | null;
  opened_at: number;
  closed_at: number | null;
};

export type OrderRecord = {
  id: number;
  pair: string;
  side: "buy" | "sell";
  price: number;
  size: number;
  status: string;
  time: number;
};
