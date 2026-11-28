import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { RateEntry } from "../lib/types";

export function useRates() {
  const [rates, setRates] = useState<RateEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<RateEntry[]>("/api/rates")
      .then(setRates)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return { rates, loading };
}
