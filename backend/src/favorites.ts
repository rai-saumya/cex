import { stmts } from "./db";

export function listFavorites(userId: number): string[] {
  const rows = stmts.getFavorites.all({ $userId: userId }) as { symbol: string }[];
  return rows.map((r) => r.symbol);
}

export function addFavorite(userId: number, symbol: string) {
  stmts.addFavorite.run({ $userId: userId, $symbol: symbol, $createdAt: Date.now() });
  return listFavorites(userId);
}

export function removeFavorite(userId: number, symbol: string) {
  stmts.removeFavorite.run({ $userId: userId, $symbol: symbol });
  return listFavorites(userId);
}
