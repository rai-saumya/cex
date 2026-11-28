import { getBalance, spend, getHistory } from "./points";
import { credit } from "./portfolio";

export type Reward = { id: string; title: string; description: string; cost: number; creditUsd: number };

export const REWARDS: Reward[] = [
  { id: "credit-5", title: "$5 USDT credit", description: "Redeem 500 BP for $5 USDT, credited instantly.", cost: 500, creditUsd: 5 },
  { id: "credit-25", title: "$25 USDT credit", description: "Redeem 2,000 BP for $25 USDT, credited instantly.", cost: 2000, creditUsd: 25 },
  { id: "credit-100", title: "$100 USDT credit", description: "Redeem 7,000 BP for $100 USDT, credited instantly.", cost: 7000, creditUsd: 100 },
];

export function getRewardsState(userId: number) {
  return {
    catalog: REWARDS,
    pointsBalance: getBalance(userId),
    history: getHistory(userId, 20),
  };
}

export function redeem(userId: number, rewardId: string) {
  const reward = REWARDS.find((r) => r.id === rewardId);
  if (!reward) return { error: "unknown reward" as const };
  if (!spend(userId, reward.cost, `redeem:${reward.id}`)) {
    return { error: "not enough BP for this reward" as const };
  }
  credit(userId, "USDT", reward.creditUsd);
  return { reward, pointsBalance: getBalance(userId) };
}
