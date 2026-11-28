import { stmts } from "./db";
import { INSTRUMENTS } from "./instruments";
import { credit, debit } from "./portfolio";

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export const LEND_CATALOG = [
  { asset: "USDT", apy: 3.49 },
  ...INSTRUMENTS.filter((i) => i.category === "crypto" && i.symbol !== "USDT/USD").map((i) => ({
    asset: i.symbol.split("/")[0]!,
    apy: i.lendApy,
  })),
];

function apyFor(asset: string): number {
  return LEND_CATALOG.find((c) => c.asset === asset)?.apy ?? 0;
}

type LendingRow = { user_id: number; asset: string; principal: number; started_at: number };

function accruedValue(row: LendingRow): number {
  const apy = apyFor(row.asset);
  const elapsedMs = Date.now() - row.started_at;
  const growth = 1 + (apy / 100) * (elapsedMs / YEAR_MS);
  return row.principal * growth;
}

function settle(userId: number, asset: string): LendingRow {
  const existing = stmts.getLendingPosition.get({ $userId: userId, $asset: asset }) as LendingRow | null;
  if (!existing) return { user_id: userId, asset, principal: 0, started_at: Date.now() };
  const value = accruedValue(existing);
  const settled: LendingRow = { user_id: userId, asset, principal: value, started_at: Date.now() };
  stmts.upsertLendingPosition.run({
    $userId: userId,
    $asset: asset,
    $principal: value,
    $startedAt: settled.started_at,
  });
  return settled;
}

export function lend(userId: number, asset: string, amount: number) {
  if (!(amount > 0)) return { error: "amount must be positive" as const };
  if (!apyFor(asset)) return { error: "this asset cannot be lent" as const };
  if (!debit(userId, asset, amount)) return { error: `insufficient ${asset} balance` as const };

  const settled = settle(userId, asset);
  const principal = settled.principal + amount;
  stmts.upsertLendingPosition.run({
    $userId: userId,
    $asset: asset,
    $principal: principal,
    $startedAt: Date.now(),
  });
  return { position: { asset, principal, apy: apyFor(asset) } };
}

export function withdrawLend(userId: number, asset: string, amount: number) {
  const settled = settle(userId, asset);
  if (!(amount > 0) || amount > settled.principal + 1e-9) {
    return { error: "amount exceeds lending balance" as const };
  }
  const remaining = Math.max(0, settled.principal - amount);
  stmts.upsertLendingPosition.run({
    $userId: userId,
    $asset: asset,
    $principal: remaining,
    $startedAt: Date.now(),
  });
  credit(userId, asset, amount);
  return { position: { asset, principal: remaining, apy: apyFor(asset) } };
}

export function getLendingPositions(userId: number) {
  const rows = stmts.getLendingPositions.all({ $userId: userId }) as LendingRow[];
  return rows.map((r) => ({
    asset: r.asset,
    principal: accruedValue(r),
    apy: apyFor(r.asset),
    since: r.started_at,
  }));
}
