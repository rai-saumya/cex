import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { PerpPosition, User } from "../lib/types";

export function usePerpPositions(user: User | null, pollMs = 4000) {
  const [positions, setPositions] = useState<PerpPosition[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    if (!user) {
      setPositions([]);
      return;
    }
    api
      .get<PerpPosition[]>("/api/perp/positions")
      .then(setPositions)
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) {
      setPositions([]);
      return;
    }
    setLoading(true);
    refresh();
    setLoading(false);
    const id = setInterval(refresh, pollMs);
    return () => clearInterval(id);
  }, [user, refresh, pollMs]);

  return { positions, loading, refresh };
}
