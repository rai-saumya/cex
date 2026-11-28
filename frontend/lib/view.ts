export type View =
  | { kind: "home" }
  | { kind: "trade"; market: "spot" | "perp"; symbol?: string; category?: "all" | "crypto" | "tradfi" }
  | { kind: "portfolio" }
  | { kind: "lend" }
  | { kind: "bp" }
  | { kind: "rewards" }
  | { kind: "watchlists" }
  | { kind: "screener" }
  | { kind: "graphs" }
  | { kind: "calendar" }
  | { kind: "rates" }
  | { kind: "placeholder"; title: string };
