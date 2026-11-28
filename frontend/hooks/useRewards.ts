import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { RewardsState, User } from "../lib/types";

export function useRewards(user: User | null) {
  const [state, setState] = useState<RewardsState | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    if (!user) {
      setState(null);
      return;
    }
    setLoading(true);
    api
      .get<RewardsState>("/api/rewards")
      .then(setState)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { state, loading, refresh };
}
