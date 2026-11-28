import { stmts } from "./db";
import { engines } from "./market";
import { isTradable } from "./instruments";
import { credit, debit } from "./portfolio";

export type PerpSide = "long" | "short";
const MAX_LEVERAGE = 50;

type PerpRow = {
  id: number;
  user_id: number;
  pair: string;
  side: PerpSide;
  size: number;
  leverage: number;
  entry_price: number;
  margin: number;
  status: "open" | "closed";
  exit_price: number | null;
  pnl: number | null;
  opened_at: number;
  closed_at: number | null;
};

export function openPosition(userId: number, pair: string, side: PerpSide, size: number, leverage: number) {
  if (!isTradable(pair)) return { error: "market not tradable" as const };
  if (!(size > 0)) return { error: "size must be positive" as const };
  if (!(leverage >= 1) || leverage > MAX_LEVERAGE) return { error: `leverage must be between 1x and ${MAX_LEVERAGE}x` as const };

  const engine = engines[pair]!;
  const entryPrice = engine.candle.close;
  const notional = entryPrice * size;
  const margin = notional / leverage;

  if (!debit(userId, "USDT", margin)) return { error: "insufficient USDT balance for margin" as const };

  const row = stmts.insertPerpPosition.get({
    $userId: userId,
    $pair: pair,
    $side: side,
    $size: size,
    $leverage: leverage,
    $entryPrice: entryPrice,
    $margin: margin,
    $openedAt: Date.now(),
  }) as PerpRow;

  return { position: withPnl(row) };
}

export function closePosition(userId: number, id: number) {
  const row = stmts.getPerpPosition.get({ $id: id, $userId: userId }) as PerpRow | null;
  if (!row || row.status !== "open") return { error: "position not found" as const };

  const engine = engines[row.pair]!;
  const exitPrice = engine.candle.close;
  const direction = row.side === "long" ? 1 : -1;
  const pnl = (exitPrice - row.entry_price) * row.size * direction;
  const payout = Math.max(0, row.margin + pnl);

  stmts.closePerpPosition.run({ $id: id, $exitPrice: exitPrice, $pnl: pnl, $closedAt: Date.now() });
  credit(userId, "USDT", payout);

  return { position: { ...row, status: "closed" as const, exit_price: exitPrice, pnl } };
}

function withPnl(row: PerpRow) {
  const engine = engines[row.pair];
  const mark = engine?.candle.close ?? row.entry_price;
  const direction = row.side === "long" ? 1 : -1;
  const unrealizedPnl = (mark - row.entry_price) * row.size * direction;
  return { ...row, markPrice: mark, unrealizedPnl };
}

export function listPositions(userId: number) {
  const rows = stmts.getOpenPerpPositions.all({ $userId: userId }) as PerpRow[];
  return rows.map(withPnl);
}

export function listClosedPositions(userId: number, limit = 50) {
  return stmts.getClosedPerpPositions.all({ $userId: userId, $limit: limit }) as PerpRow[];
}
