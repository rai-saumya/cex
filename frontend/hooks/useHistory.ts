import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { ClosedPerpPosition, OrderRecord, User } from "../lib/types";

function useListEndpoint<T>(user: User | null, path: string, pollMs: number) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    if (!user) {
      setData([]);
      return;
    }
    api
      .get<T[]>(path)
      .then(setData)
      .catch(() => {});
  }, [user, path]);

  useEffect(() => {
    if (!user) {
      setData([]);
      return;
    }
    setLoading(true);
    refresh();
    setLoading(false);
    const id = setInterval(refresh, pollMs);
    return () => clearInterval(id);
  }, [user, refresh, pollMs]);

  return { data, loading, refresh };
}

export function useOrderHistory(user: User | null, pollMs = 8000) {
  const { data, loading, refresh } = useListEndpoint<OrderRecord>(user, "/api/orders/history", pollMs);
  return { orders: data, loading, refresh };
}

export function usePerpHistory(user: User | null, pollMs = 8000) {
  const { data, loading, refresh } = useListEndpoint<ClosedPerpPosition>(user, "/api/perp/positions/history", pollMs);
  return { positions: data, loading, refresh };
}
