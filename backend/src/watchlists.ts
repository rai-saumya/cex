import { stmts } from "./db";

export type Watchlist = { id: number; name: string; symbols: string[] };

type WatchlistRow = { id: number; user_id: number; name: string; created_at: number };

function withItems(row: WatchlistRow): Watchlist {
  const items = stmts.getWatchlistItems.all({ $watchlistId: row.id }) as { symbol: string }[];
  return { id: row.id, name: row.name, symbols: items.map((i) => i.symbol) };
}

export function listWatchlists(userId: number): Watchlist[] {
  const rows = stmts.getWatchlists.all({ $userId: userId }) as WatchlistRow[];
  return rows.map(withItems);
}

export function createWatchlist(userId: number, name: string) {
  if (!name.trim()) return { error: "name is required" as const };
  const row = stmts.insertWatchlist.get({ $userId: userId, $name: name.trim(), $createdAt: Date.now() }) as WatchlistRow;
  return { watchlist: withItems(row) };
}

export function deleteWatchlist(userId: number, id: number) {
  stmts.deleteWatchlistItems.run({ $watchlistId: id });
  stmts.deleteWatchlist.run({ $id: id, $userId: userId });
}

export function addItem(userId: number, watchlistId: number, symbol: string) {
  const row = stmts.getWatchlist.get({ $id: watchlistId, $userId: userId }) as WatchlistRow | null;
  if (!row) return { error: "watchlist not found" as const };
  stmts.addWatchlistItem.run({ $watchlistId: watchlistId, $symbol: symbol, $createdAt: Date.now() });
  return { watchlist: withItems(row) };
}

export function removeItem(userId: number, watchlistId: number, symbol: string) {
  const row = stmts.getWatchlist.get({ $id: watchlistId, $userId: userId }) as WatchlistRow | null;
  if (!row) return { error: "watchlist not found" as const };
  stmts.removeWatchlistItem.run({ $watchlistId: watchlistId, $symbol: symbol });
  return { watchlist: withItems(row) };
}
