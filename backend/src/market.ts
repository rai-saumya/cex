import { stmts } from "./db";
import { INSTRUMENTS } from "./instruments";

export type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number };
export type Trade = { id: number; pair: string; price: number; size: number; side: "buy" | "sell"; time: number };
export type OrderRow = { price: number; size: number; total: number };
export type Stats24h = {
  last: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  changePct: number;
};

const CANDLE_MS = 60_000;
const BACKFILL_CANDLES = 1440; // 24h of 1-minute candles

type Listener = (symbol: string, event: { type: "candle" | "trade"; data: unknown }) => void;

class MarketEngine {
  symbol: string;
  volatility: number;
  candle: Candle;
  listeners: Listener[] = [];

  constructor(symbol: string, basePrice: number, volatility: number) {
    this.symbol = symbol;
    this.volatility = volatility;
    const floor = Math.floor(Date.now() / CANDLE_MS) * CANDLE_MS;

    const [mostRecent] = stmts.getCandles.all({ $pair: symbol, $limit: 1 }) as Candle[];

    if (mostRecent) {
      // Resume from whatever we already have. Never re-run the seed loop over existing
      // rows here: upsertCandle's ON CONFLICT only updates high/low/close/volume, not open,
      // so re-seeding a time slot that already exists would silently stitch together a
      // stale `open` with a freshly-rolled `close` from an unrelated random walk — producing
      // candles with a huge, nonsensical high/low spread. Any gap since the last tick (the
      // server was stopped, or this is a hot-reload after idle time) is bridged forward
      // from the last known close instead, which only ever inserts *new* time slots.
      let last = mostRecent.close;
      const bridgeStart = Math.max(mostRecent.time + CANDLE_MS, floor - BACKFILL_CANDLES * CANDLE_MS);
      for (let time = bridgeStart; time < floor; time += CANDLE_MS) {
        const open = last;
        const close = Math.max(0.0000001, open * (1 + (Math.random() - 0.5) * volatility * 2));
        const high = Math.max(open, close) * (1 + Math.random() * volatility);
        const low = Math.min(open, close) * (1 - Math.random() * volatility);
        stmts.upsertCandle.run({ $pair: symbol, $time: time, $open: open, $high: high, $low: low, $close: close, $volume: 0 });
        last = close;
      }
      this.candle =
        mostRecent.time === floor
          ? { ...mostRecent }
          : { time: floor, open: last, high: last, low: last, close: last, volume: 0 };
      this.persistCandle();
      return;
    }

    // True cold start: this symbol has never been seeded before.
    let last = basePrice * (1 + (Math.random() - 0.5) * 0.02);
    for (let i = BACKFILL_CANDLES - 1; i >= 1; i--) {
      const time = floor - i * CANDLE_MS;
      const open = last;
      const close = Math.max(0.0000001, open * (1 + (Math.random() - 0.5) * volatility * 2));
      const high = Math.max(open, close) * (1 + Math.random() * volatility);
      const low = Math.min(open, close) * (1 - Math.random() * volatility);
      const volume = Math.random() * 40 + 5;
      stmts.upsertCandle.run({
        $pair: symbol,
        $time: time,
        $open: open,
        $high: high,
        $low: low,
        $close: close,
        $volume: volume,
      });
      last = close;
    }

    this.candle = { time: floor, open: last, high: last, low: last, close: last, volume: 0 };
    this.persistCandle();
  }

  private persistCandle() {
    stmts.upsertCandle.run({
      $pair: this.symbol,
      $time: this.candle.time,
      $open: this.candle.open,
      $high: this.candle.high,
      $low: this.candle.low,
      $close: this.candle.close,
      $volume: this.candle.volume,
    });
  }

  tick() {
    const drift = 1 + (Math.random() - 0.5) * this.volatility;
    const close = Math.max(0.0000001, this.candle.close * drift);
    this.candle.close = close;
    this.candle.high = Math.max(this.candle.high, close);
    this.candle.low = Math.min(this.candle.low, close);
    this.candle.volume += Math.random() * 2;
    this.persistCandle();
    this.emit({ type: "candle", data: this.candle });

    if (Math.random() < 0.6) this.recordTrade();
  }

  roll() {
    const time = this.candle.time + CANDLE_MS;
    const open = this.candle.close;
    this.candle = { time, open, high: open, low: open, close: open, volume: 0 };
    this.persistCandle();
    this.emit({ type: "candle", data: this.candle });
  }

  recordTrade(forcedSize?: number, forcedSide?: "buy" | "sell") {
    const side: "buy" | "sell" = forcedSide ?? (Math.random() > 0.5 ? "buy" : "sell");
    const size = forcedSize ?? Math.round((Math.random() * 1.2 + 0.01) * 1000) / 1000;
    const row = stmts.insertTrade.get({
      $pair: this.symbol,
      $price: this.candle.close,
      $size: size,
      $side: side,
      $time: Date.now(),
    }) as Trade;
    this.emit({ type: "trade", data: row });
    return row;
  }

  orderBook(): { bids: OrderRow[]; asks: OrderRow[] } {
    const mid = this.candle.close;
    const build = (dir: 1 | -1) => {
      const rows: OrderRow[] = [];
      let total = 0;
      for (let i = 0; i < 12; i++) {
        const price = mid + dir * (i + 1) * mid * 0.0004;
        const size = Math.round((Math.random() * 2 + 0.05) * 1000) / 1000;
        total += size;
        rows.push({ price, size, total });
      }
      return rows;
    };
    return { bids: build(-1), asks: build(1) };
  }

  candles(limit = 60): Candle[] {
    const rows = stmts.getCandles.all({ $pair: this.symbol, $limit: limit }) as Candle[];
    return rows.reverse();
  }

  trades(limit = 30): Trade[] {
    return stmts.getTrades.all({ $pair: this.symbol, $limit: limit }) as Trade[];
  }

  stats24h(): Stats24h {
    const since = Date.now() - 24 * 60 * 60 * 1000;
    const rows = stmts.getCandlesSince.all({ $pair: this.symbol, $since: since }) as Candle[];
    if (rows.length === 0) {
      const last = this.candle.close;
      return { last, open: last, high: last, low: last, volume: 0, changePct: 0 };
    }
    const open = rows[0]!.open;
    const last = this.candle.close;
    const high = Math.max(...rows.map((r) => r.high), last);
    const low = Math.min(...rows.map((r) => r.low), last);
    const volume = rows.reduce((sum, r) => sum + r.volume, 0);
    const changePct = open ? ((last - open) / open) * 100 : 0;
    return { last, open, high, low, volume, changePct };
  }

  placeOrder(side: "buy" | "sell", size: number, userId: number) {
    stmts.insertOrder.get({
      $userId: userId,
      $pair: this.symbol,
      $side: side,
      $price: this.candle.close,
      $size: size,
      $status: "filled",
      $time: Date.now(),
    });
    return this.recordTrade(size, side);
  }

  on(fn: Listener) {
    this.listeners.push(fn);
  }

  off(fn: Listener) {
    this.listeners = this.listeners.filter((l) => l !== fn);
  }

  private emit(event: { type: "candle" | "trade"; data: unknown }) {
    for (const fn of this.listeners) fn(this.symbol, event);
  }
}

export const engines: Record<string, MarketEngine> = Object.fromEntries(
  INSTRUMENTS.map((i) => [i.symbol, new MarketEngine(i.symbol, i.basePrice, i.volatility)])
);

setInterval(() => {
  for (const symbol in engines) engines[symbol]!.tick();
}, 1000);

setInterval(() => {
  for (const symbol in engines) engines[symbol]!.roll();
}, CANDLE_MS);
