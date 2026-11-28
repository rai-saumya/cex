import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { DaySummary } from "../lib/types";

export function useCalendar(month: string) {
  const [days, setDays] = useState<DaySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get<DaySummary[]>(`/api/calendar?month=${month}`)
      .then((data) => !cancelled && setDays(data))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "failed to load"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [month]);

  return { days, loading, error };
}
