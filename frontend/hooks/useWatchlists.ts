import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { User, Watchlist } from "../lib/types";

export function useWatchlists(user: User | null) {
  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    if (!user) {
      setWatchlists([]);
      return;
    }
    setLoading(true);
    api
      .get<Watchlist[]>("/api/watchlists")
      .then(setWatchlists)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function create(name: string) {
    await api.post("/api/watchlists", { name });
    refresh();
  }

  async function remove(id: number) {
    await api.del(`/api/watchlists/${id}`);
    refresh();
  }

  async function addSymbol(id: number, symbol: string) {
    await api.post(`/api/watchlists/${id}/items`, { symbol });
    refresh();
  }

  async function removeSymbol(id: number, symbol: string) {
    await api.del(`/api/watchlists/${id}/items/${encodeURIComponent(symbol)}`);
    refresh();
  }

  return { watchlists, loading, create, remove, addSymbol, removeSymbol };
}
