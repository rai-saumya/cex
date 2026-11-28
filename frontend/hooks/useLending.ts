import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { LendCatalogEntry, LendPosition, User } from "../lib/types";

export function useLending(user: User | null) {
  const [catalog, setCatalog] = useState<LendCatalogEntry[]>([]);
  const [positions, setPositions] = useState<LendPosition[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    if (!user) {
      setCatalog([]);
      setPositions([]);
      return;
    }
    setLoading(true);
    api
      .get<{ catalog: LendCatalogEntry[]; positions: LendPosition[] }>("/api/lend")
      .then((data) => {
        setCatalog(data.catalog);
        setPositions(data.positions);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { catalog, positions, loading, refresh };
}
