import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { User } from "../lib/types";

export function useFavorites(user: User | null) {
  const [favorites, setFavorites] = useState<string[]>([]);

  const refresh = useCallback(() => {
    if (!user) {
      setFavorites([]);
      return;
    }
    api
      .get<string[]>("/api/favorites")
      .then(setFavorites)
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function toggle(symbol: string) {
    if (!user) return;
    if (favorites.includes(symbol)) {
      const next = await api.del<string[]>(`/api/favorites/${encodeURIComponent(symbol)}`);
      setFavorites(next);
    } else {
      const next = await api.post<string[]>("/api/favorites", { symbol });
      setFavorites(next);
    }
  }

  return { favorites, toggle };
}
