import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Candle } from "../lib/types";

export function useCandleSeries(symbols: string[], limit: number) {
  const key = symbols.join(",");
  const [series, setSeries] = useState<Record<string, number[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!key) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all(
      symbols.map((s) =>
        api
          .get<Candle[]>(`/api/candles?pair=${encodeURIComponent(s)}&limit=${limit}`)
          .then((candles) => [s, candles.map((c) => c.close)] as const)
          .catch(() => [s, []] as const)
      )
    )
      .then((pairs) => {
        if (cancelled) return;
        setSeries(Object.fromEntries(pairs));
      })
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, limit]);

  return { series, loading };
}
