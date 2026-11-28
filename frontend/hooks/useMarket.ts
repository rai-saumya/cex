import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Candle, OrderRow, Trade } from "../lib/types";

export function useMarket(pair: string, candleLimit = 180) {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [book, setBook] = useState<{ bids: OrderRow[]; asks: OrderRow[] }>({ bids: [], asks: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Candles are refetched whenever the requested window size changes (e.g. the
  // timeframe buttons), independent of the trades/orderbook/websocket subscription below.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get<Candle[]>(`/api/candles?pair=${encodeURIComponent(pair)}&limit=${candleLimit}`)
      .then((c) => !cancelled && setCandles(c))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "failed to load candles"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [pair, candleLimit]);

  useEffect(() => {
    let cancelled = false;
    setError(null);

    Promise.all([
      api.get<Trade[]>(`/api/trades?pair=${encodeURIComponent(pair)}`),
      api.get<{ bids: OrderRow[]; asks: OrderRow[] }>(`/api/orderbook?pair=${encodeURIComponent(pair)}`),
    ])
      .then(([t, b]) => {
        if (cancelled) return;
        setTrades(t);
        setBook(b);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "failed to load market data");
      });

    const ws = new WebSocket(`ws://${location.host}/ws?pair=${encodeURIComponent(pair)}`);
    ws.onmessage = (ev) => {
      const { type, data } = JSON.parse(ev.data);
      if (type === "candle") {
        setCandles((cs) => {
          const last = cs[cs.length - 1];
          if (last && last.time === data.time) return [...cs.slice(0, -1), data];
          return [...cs.slice(-1439), data];
        });
      } else if (type === "trade") {
        setTrades((ts) => [data, ...ts].slice(0, 30));
      }
    };

    const bookPoll = setInterval(() => {
      api
        .get<{ bids: OrderRow[]; asks: OrderRow[] }>(`/api/orderbook?pair=${encodeURIComponent(pair)}`)
        .then((b) => !cancelled && setBook(b))
        .catch(() => {});
    }, 3000);

    return () => {
      cancelled = true;
      ws.close();
      clearInterval(bookPoll);
    };
  }, [pair]);

  const mid = candles[candles.length - 1]?.close ?? 0;

  return { candles, trades, book, mid, loading, error };
}
