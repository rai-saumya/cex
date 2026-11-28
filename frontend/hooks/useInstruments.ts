import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Instrument } from "../lib/types";

export function useInstruments(pollMs = 4000) {
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await api.get<Instrument[]>("/api/instruments");
        if (!cancelled) {
          setInstruments(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "failed to load markets");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    const id = setInterval(load, pollMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [pollMs]);

  return { instruments, loading, error };
}
