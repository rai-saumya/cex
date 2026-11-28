import { stmts } from "./db";

export type PointsEntry = { id: number; user_id: number; amount: number; reason: string; created_at: number };

export function award(userId: number, amount: number, reason: string) {
  if (amount <= 0) return;
  stmts.insertPointsEntry.run({ $userId: userId, $amount: amount, $reason: reason, $createdAt: Date.now() });
}

export function spend(userId: number, amount: number, reason: string): boolean {
  if (amount <= 0) return true;
  if (getBalance(userId) < amount - 1e-9) return false;
  stmts.insertPointsEntry.run({ $userId: userId, $amount: -amount, $reason: reason, $createdAt: Date.now() });
  return true;
}

export function getBalance(userId: number): number {
  const row = stmts.getPointsBalance.get({ $userId: userId }) as { balance: number };
  return row.balance;
}

export function getHistory(userId: number, limit = 50): PointsEntry[] {
  return stmts.getPointsHistory.all({ $userId: userId, $limit: limit }) as PointsEntry[];
}

// Simple, transparent earn rules — not meant to be a real points economy, just enough to be real.
export const EARN_RULES = {
  tradeUsd: { perUsd: 10, points: 1, label: "1 BP per $10 traded" },
  deposit: { perUsd: 100, points: 1, label: "1 BP per $100 deposited" },
  lend: { flat: 5, label: "5 BP per lend action" },
  perpOpen: { flat: 10, label: "10 BP per leveraged position opened" },
};

export function pointsForTrade(notionalUsd: number) {
  return Math.floor(notionalUsd / EARN_RULES.tradeUsd.perUsd) * EARN_RULES.tradeUsd.points;
}

export function pointsForDeposit(amountUsd: number) {
  return Math.floor(amountUsd / EARN_RULES.deposit.perUsd) * EARN_RULES.deposit.points;
}
