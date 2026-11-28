import { useEffect, useState } from "react";
import { api } from "../lib/api";

export type Stats = { last: number; open: number; high: number; low: number; volume: number; changePct: number };

export function useStats(pair: string, pollMs = 5000) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let cancelled = false;
    function load() {
      api
        .get<Stats>(`/api/stats?pair=${encodeURIComponent(pair)}`)
        .then((data) => !cancelled && setStats(data))
        .catch(() => {});
    }
    load();
    const id = setInterval(load, pollMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [pair, pollMs]);

  return stats;
}
