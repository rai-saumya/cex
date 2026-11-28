export type Category = "crypto" | "index" | "stock" | "commodity";

export type Instrument = {
  symbol: string;
  name: string;
  category: Category;
  basePrice: number;
  volatility: number;
  lendApy: number;
  borrowApy: number;
};

export const INSTRUMENTS: Instrument[] = [
  { symbol: "BTC/USDT", name: "Bitcoin", category: "crypto", basePrice: 68420.5, volatility: 0.0015, lendApy: 1.2, borrowApy: 3.1 },
  { symbol: "ETH/USDT", name: "Ethereum", category: "crypto", basePrice: 3542.1, volatility: 0.0018, lendApy: 1.8, borrowApy: 3.6 },
  { symbol: "SOL/USDT", name: "Solana", category: "crypto", basePrice: 162.3, volatility: 0.0022, lendApy: 3.14, borrowApy: 1.29 },
  { symbol: "AAVE/USDT", name: "Aave", category: "crypto", basePrice: 92.65, volatility: 0.002, lendApy: 2.4, borrowApy: 4.1 },
  { symbol: "POL/USDT", name: "Polygon", category: "crypto", basePrice: 0.07541, volatility: 0.0025, lendApy: 2.1, borrowApy: 3.9 },
  { symbol: "LINK/USDT", name: "Chainlink", category: "crypto", basePrice: 9.13, volatility: 0.002, lendApy: 1.9, borrowApy: 3.4 },
  { symbol: "PEPE/USDT", name: "Pepe", category: "crypto", basePrice: 0.0000091, volatility: 0.004, lendApy: 0.3, borrowApy: 6.2 },
  { symbol: "SHIB/USDT", name: "Shiba Inu", category: "crypto", basePrice: 0.0000142, volatility: 0.0038, lendApy: 0.3, borrowApy: 6.0 },
  { symbol: "USDT/USD", name: "Tether", category: "crypto", basePrice: 0.9992, volatility: 0.00005, lendApy: 3.49, borrowApy: 0.5 },
  { symbol: "SPY", name: "S&P 500 ETF", category: "stock", basePrice: 580.2, volatility: 0.0006, lendApy: 0, borrowApy: 0 },
  { symbol: "QQQ", name: "Nasdaq 100 ETF", category: "stock", basePrice: 492.8, volatility: 0.0008, lendApy: 0, borrowApy: 0 },
  { symbol: "ACWI", name: "MSCI World", category: "index", basePrice: 150.39, volatility: 0.0005, lendApy: 0, borrowApy: 0 },
  { symbol: "GOLD", name: "Gold", category: "commodity", basePrice: 334.83, volatility: 0.0007, lendApy: 0, borrowApy: 0 },
  { symbol: "OIL", name: "Crude Oil", category: "commodity", basePrice: 138.58, volatility: 0.001, lendApy: 0, borrowApy: 0 },
];

export const TRADABLE = INSTRUMENTS.filter((i) => i.category === "crypto" || i.category === "stock").map(
  (i) => i.symbol
);

export function instrument(symbol: string): Instrument | undefined {
  return INSTRUMENTS.find((i) => i.symbol === symbol);
}

export function isTradable(symbol: string): boolean {
  return TRADABLE.includes(symbol);
}

export type PerpGroup = "crypto" | "tradfi";

export function perpGroup(category: Category): PerpGroup {
  return category === "crypto" ? "crypto" : "tradfi";
}

export function baseAsset(pair: string): string {
  return pair.split("/")[0]!;
}

export function quoteAsset(pair: string): string {
  return pair.split("/")[1] ?? "USDT";
}
