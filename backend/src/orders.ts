import { stmts } from "./db";

export type OrderRecord = {
  id: number;
  user_id: number;
  pair: string;
  side: "buy" | "sell";
  price: number;
  size: number;
  status: string;
  time: number;
};

export function listOrders(userId: number, limit = 50): OrderRecord[] {
  return stmts.getOrdersByUser.all({ $userId: userId, $limit: limit }) as OrderRecord[];
}
