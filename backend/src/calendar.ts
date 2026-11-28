import { stmts } from "./db";
import { INSTRUMENTS } from "./instruments";
import type { Candle } from "./market";

const DAY_MS = 24 * 60 * 60 * 1000;

export type DaySummary = {
  date: string;
  topMover: { symbol: string; changePct: number } | null;
  totalVolume: number;
  instrumentsActive: number;
};

export function getMonthSummary(year: number, month: number): DaySummary[] {
  const monthStart = Date.UTC(year, month - 1, 1);
  const monthEnd = Date.UTC(year, month, 1);
  const daysInMonth = Math.round((monthEnd - monthStart) / DAY_MS);

  const days: DaySummary[] = Array.from({ length: daysInMonth }, (_, i) => ({
    date: new Date(monthStart + i * DAY_MS).toISOString().slice(0, 10),
    topMover: null,
    totalVolume: 0,
    instrumentsActive: 0,
  }));

  for (const instrument of INSTRUMENTS) {
    const rows = stmts.getCandlesRange.all({
      $pair: instrument.symbol,
      $since: monthStart,
      $until: monthEnd,
    }) as Candle[];
    if (rows.length === 0) continue;

    const byDay = new Map<number, Candle[]>();
    for (const row of rows) {
      const dayIndex = Math.floor((row.time - monthStart) / DAY_MS);
      const bucket = byDay.get(dayIndex);
      if (bucket) bucket.push(row);
      else byDay.set(dayIndex, [row]);
    }

    for (const [dayIndex, candles] of byDay) {
      const day = days[dayIndex];
      if (!day) continue;
      const open = candles[0]!.open;
      const close = candles[candles.length - 1]!.close;
      const changePct = open ? ((close - open) / open) * 100 : 0;
      const volume = candles.reduce((sum, c) => sum + c.volume, 0);

      day.totalVolume += volume;
      day.instrumentsActive += 1;
      if (!day.topMover || Math.abs(changePct) > Math.abs(day.topMover.changePct)) {
        day.topMover = { symbol: instrument.symbol, changePct };
      }
    }
  }

  return days;
}
