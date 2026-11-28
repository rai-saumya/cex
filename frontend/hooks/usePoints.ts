import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { PointsState, User } from "../lib/types";

export function usePoints(user: User | null) {
  const [state, setState] = useState<PointsState | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    if (!user) {
      setState(null);
      return;
    }
    setLoading(true);
    api
      .get<PointsState>("/api/points")
      .then(setState)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { state, loading, refresh };
}
