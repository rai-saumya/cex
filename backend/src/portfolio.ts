import { stmts } from "./db";
import { engines } from "./market";

export type Balance = { asset: string; amount: number };

const DEMO_DEPOSIT_CAP = 1_000_000;

export function getBalance(userId: number, asset: string): number {
  const row = stmts.getBalance.get({ $userId: userId, $asset: asset }) as { amount: number } | null;
  return row?.amount ?? 0;
}

export function credit(userId: number, asset: string, amount: number) {
  if (amount <= 0) return;
  stmts.upsertBalance.run({ $userId: userId, $asset: asset, $amount: amount });
}

export function debit(userId: number, asset: string, amount: number): boolean {
  if (amount <= 0) return true;
  const have = getBalance(userId, asset);
  if (have < amount - 1e-9) return false;
  stmts.upsertBalance.run({ $userId: userId, $asset: asset, $amount: -amount });
  return true;
}

export function deposit(userId: number, amount: number) {
  if (!(amount > 0) || amount > DEMO_DEPOSIT_CAP) {
    return { error: `amount must be between 0 and ${DEMO_DEPOSIT_CAP}` as const };
  }
  credit(userId, "USDT", amount);
  return { balance: getBalance(userId, "USDT") };
}

export function priceOf(asset: string): number {
  if (asset === "USDT" || asset === "USD") return 1;
  const pair = `${asset}/USDT`;
  const engine = engines[pair] ?? engines[asset];
  return engine?.candle.close ?? 0;
}

export function convert(userId: number, from: string, to: string, amount: number) {
  if (!(amount > 0)) return { error: "amount must be positive" as const };
  if (from === to) return { error: "choose two different assets" as const };

  const fromPrice = priceOf(from);
  const toPrice = priceOf(to);
  if (!fromPrice) return { error: `no price available for ${from}` as const };
  if (!toPrice) return { error: `no price available for ${to}` as const };

  if (!debit(userId, from, amount)) return { error: `insufficient ${from} balance` as const };
  const received = (amount * fromPrice) / toPrice;
  credit(userId, to, received);
  return { from, to, amount, received };
}

export function getPortfolio(userId: number) {
  const rows = stmts.getBalances.all({ $userId: userId }) as Balance[];
  const balances = rows.map((r) => ({
    asset: r.asset,
    amount: r.amount,
    valueUsd: r.amount * priceOf(r.asset),
  }));
  const totalValueUsd = balances.reduce((sum, b) => sum + b.valueUsd, 0);
  return { balances, totalValueUsd };
}
