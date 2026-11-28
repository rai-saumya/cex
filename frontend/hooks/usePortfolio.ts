import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Portfolio, User } from "../lib/types";

export function usePortfolio(user: User | null) {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    if (!user) {
      setPortfolio(null);
      return;
    }
    setLoading(true);
    api
      .get<Portfolio>("/api/portfolio")
      .then(setPortfolio)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { portfolio, loading, refresh };
}
