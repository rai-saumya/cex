import index from "../frontend/index.html";
import { engines } from "./src/market";
import { INSTRUMENTS, isTradable, baseAsset, quoteAsset, instrument, perpGroup } from "./src/instruments";
import {
  signup,
  login,
  logout,
  resetPassword,
  userFromRequest,
  sessionToken,
  clearSessionCookie,
  createWalletNonce,
  verifyWallet,
  type WalletChain,
  type User,
} from "./src/auth";
import { deposit, getPortfolio, credit, debit, convert } from "./src/portfolio";
import { LEND_CATALOG, lend, withdrawLend, getLendingPositions } from "./src/lending";
import { openPosition, closePosition, listPositions, listClosedPositions } from "./src/perps";
import { listOrders } from "./src/orders";
import { listFavorites, addFavorite, removeFavorite } from "./src/favorites";
import { award, getBalance as getPointsBalance, getHistory as getPointsHistory, pointsForTrade, pointsForDeposit, EARN_RULES } from "./src/points";
import { getRewardsState, redeem } from "./src/rewards";
import { listWatchlists, createWatchlist, deleteWatchlist, addItem as addWatchlistItem, removeItem as removeWatchlistItem } from "./src/watchlists";
import { getMonthSummary } from "./src/calendar";

function isChain(value: unknown): value is WalletChain {
  return value === "evm" || value === "solana";
}

function isSymbol(value: unknown): value is string {
  return typeof value === "string" && !!instrument(value);
}

function json(data: unknown, init?: ResponseInit) {
  return Response.json(data, init);
}

function requireUser(req: Request): User | { error: Response } {
  const user = userFromRequest(req);
  if (!user) return { error: json({ error: "sign in required" }, { status: 401 }) };
  return user;
}

let server: ReturnType<typeof Bun.serve>;
server = Bun.serve({
  routes: {
    "/": index,

    "/api/instruments": () =>
      json(
        INSTRUMENTS.map((i) => ({
          symbol: i.symbol,
          name: i.name,
          category: i.category,
          tradable: isTradable(i.symbol),
          perpGroup: perpGroup(i.category),
          lendApy: i.lendApy,
          borrowApy: i.borrowApy,
          ...engines[i.symbol]!.stats24h(),
        }))
      ),

    "/api/candles": (req) => {
      const url = new URL(req.url);
      const pair = url.searchParams.get("pair");
      if (!isSymbol(pair)) return json({ error: "unknown symbol" }, { status: 400 });
      const limit = Number(url.searchParams.get("limit") ?? 60);
      return json(engines[pair]!.candles(limit));
    },

    "/api/stats": (req) => {
      const url = new URL(req.url);
      const pair = url.searchParams.get("pair");
      if (!isSymbol(pair)) return json({ error: "unknown symbol" }, { status: 400 });
      return json(engines[pair]!.stats24h());
    },

    "/api/orderbook": (req) => {
      const url = new URL(req.url);
      const pair = url.searchParams.get("pair");
      if (!isSymbol(pair)) return json({ error: "unknown symbol" }, { status: 400 });
      return json(engines[pair]!.orderBook());
    },

    "/api/trades": (req) => {
      const url = new URL(req.url);
      const pair = url.searchParams.get("pair");
      if (!isSymbol(pair)) return json({ error: "unknown symbol" }, { status: 400 });
      const limit = Number(url.searchParams.get("limit") ?? 30);
      return json(engines[pair]!.trades(limit));
    },

    "/api/orders": {
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;

        const body = await req.json().catch(() => null);
        const pair = body?.pair;
        const side = body?.side;
        const size = Number(body?.size);
        if (!isTradable(pair) || (side !== "buy" && side !== "sell") || !(size > 0)) {
          return json({ error: "invalid order" }, { status: 400 });
        }

        const engine = engines[pair]!;
        const price = engine.candle.close;
        const base = baseAsset(pair);
        const quote = quoteAsset(pair);
        const cost = price * size;

        if (side === "buy") {
          if (!debit(user.id, quote, cost)) return json({ error: `insufficient ${quote} balance` }, { status: 400 });
          credit(user.id, base, size);
        } else {
          if (!debit(user.id, base, size)) return json({ error: `insufficient ${base} balance` }, { status: 400 });
          credit(user.id, quote, cost);
        }

        const trade = engine.placeOrder(side, size, user.id);
        award(user.id, pointsForTrade(cost), "trade");
        return json(trade, { status: 201 });
      },
    },

    "/api/wallet/deposit": {
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const body = await req.json().catch(() => null);
        const amount = Number(body?.amount);
        const result = deposit(user.id, amount);
        if ("error" in result) return json(result, { status: 400 });
        award(user.id, pointsForDeposit(amount), "deposit");
        return json(result);
      },
    },

    "/api/wallet/convert": {
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const body = await req.json().catch(() => null);
        const from = body?.from;
        const to = body?.to;
        const amount = Number(body?.amount);
        if (typeof from !== "string" || typeof to !== "string") {
          return json({ error: "invalid request" }, { status: 400 });
        }
        const result = convert(user.id, from, to, amount);
        if ("error" in result) return json(result, { status: 400 });
        return json(result);
      },
    },

    "/api/portfolio": (req) => {
      const user = requireUser(req);
      if ("error" in user) return user.error;
      return json(getPortfolio(user.id));
    },

    "/api/favorites": {
      GET: (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        return json(listFavorites(user.id));
      },
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const body = await req.json().catch(() => null);
        if (!isSymbol(body?.symbol)) return json({ error: "unknown symbol" }, { status: 400 });
        return json(addFavorite(user.id, body.symbol));
      },
    },

    "/api/favorites/:symbol": {
      DELETE: (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        return json(removeFavorite(user.id, decodeURIComponent(req.params.symbol)));
      },
    },

    "/api/lend": {
      GET: (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        return json({ catalog: LEND_CATALOG, positions: getLendingPositions(user.id) });
      },
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const body = await req.json().catch(() => null);
        const asset = body?.asset;
        const amount = Number(body?.amount);
        if (typeof asset !== "string") return json({ error: "invalid request" }, { status: 400 });
        const result = lend(user.id, asset, amount);
        if ("error" in result) return json(result, { status: 400 });
        award(user.id, EARN_RULES.lend.flat, "lend");
        return json(result, { status: 201 });
      },
    },

    "/api/lend/withdraw": {
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const body = await req.json().catch(() => null);
        const asset = body?.asset;
        const amount = Number(body?.amount);
        if (typeof asset !== "string") return json({ error: "invalid request" }, { status: 400 });
        const result = withdrawLend(user.id, asset, amount);
        if ("error" in result) return json(result, { status: 400 });
        return json(result);
      },
    },

    "/api/perp/positions": (req) => {
      const user = requireUser(req);
      if ("error" in user) return user.error;
      return json(listPositions(user.id));
    },

    "/api/perp/positions/history": (req) => {
      const user = requireUser(req);
      if ("error" in user) return user.error;
      return json(listClosedPositions(user.id));
    },

    "/api/orders/history": (req) => {
      const user = requireUser(req);
      if ("error" in user) return user.error;
      return json(listOrders(user.id));
    },

    "/api/perp/open": {
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const body = await req.json().catch(() => null);
        const pair = body?.pair;
        const side = body?.side;
        const size = Number(body?.size);
        const leverage = Number(body?.leverage);
        if (typeof pair !== "string" || (side !== "long" && side !== "short")) {
          return json({ error: "invalid request" }, { status: 400 });
        }
        const result = openPosition(user.id, pair, side, size, leverage);
        if ("error" in result) return json(result, { status: 400 });
        award(user.id, EARN_RULES.perpOpen.flat, "perp_open");
        return json(result, { status: 201 });
      },
    },

    "/api/perp/close/:id": {
      POST: (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const id = Number(req.params.id);
        const result = closePosition(user.id, id);
        if ("error" in result) return json(result, { status: 400 });
        return json(result);
      },
    },

    "/api/points": (req) => {
      const user = requireUser(req);
      if ("error" in user) return user.error;
      return json({ balance: getPointsBalance(user.id), history: getPointsHistory(user.id), rules: EARN_RULES });
    },

    "/api/rewards": {
      GET: (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        return json(getRewardsState(user.id));
      },
    },

    "/api/rewards/redeem": {
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const body = await req.json().catch(() => null);
        if (typeof body?.rewardId !== "string") return json({ error: "invalid request" }, { status: 400 });
        const result = redeem(user.id, body.rewardId);
        if ("error" in result) return json(result, { status: 400 });
        return json(result);
      },
    },

    "/api/watchlists": {
      GET: (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        return json(listWatchlists(user.id));
      },
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const body = await req.json().catch(() => null);
        if (typeof body?.name !== "string") return json({ error: "invalid request" }, { status: 400 });
        const result = createWatchlist(user.id, body.name);
        if ("error" in result) return json(result, { status: 400 });
        return json(result.watchlist, { status: 201 });
      },
    },

    "/api/watchlists/:id": {
      DELETE: (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        deleteWatchlist(user.id, Number(req.params.id));
        return json({ ok: true });
      },
    },

    "/api/watchlists/:id/items": {
      POST: async (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const body = await req.json().catch(() => null);
        if (!isSymbol(body?.symbol)) return json({ error: "unknown symbol" }, { status: 400 });
        const result = addWatchlistItem(user.id, Number(req.params.id), body.symbol);
        if ("error" in result) return json(result, { status: 404 });
        return json(result.watchlist, { status: 201 });
      },
    },

    "/api/watchlists/:id/items/:symbol": {
      DELETE: (req) => {
        const user = requireUser(req);
        if ("error" in user) return user.error;
        const result = removeWatchlistItem(user.id, Number(req.params.id), decodeURIComponent(req.params.symbol));
        if ("error" in result) return json(result, { status: 404 });
        return json(result.watchlist);
      },
    },

    "/api/calendar": (req) => {
      const url = new URL(req.url);
      const month = url.searchParams.get("month");
      const match = month?.match(/^(\d{4})-(\d{2})$/);
      if (!match) return json({ error: "month must be YYYY-MM" }, { status: 400 });
      return json(getMonthSummary(Number(match[1]), Number(match[2])));
    },

    "/api/rates": () =>
      json(
        INSTRUMENTS.map((i) => ({
          symbol: i.symbol,
          name: i.name,
          category: i.category,
          lendApy: i.lendApy,
          borrowApy: i.borrowApy,
        }))
      ),

    "/api/auth/signup": {
      POST: async (req) => {
        const body = await req.json().catch(() => null);
        const email = body?.email;
        const password = body?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return json({ error: "invalid request" }, { status: 400 });
        }
        const result = await signup(email, password);
        if ("error" in result) return json({ error: result.error }, { status: 400 });
        return json({ user: result.user }, { status: 201, headers: { "Set-Cookie": result.cookie } });
      },
    },

    "/api/auth/login": {
      POST: async (req) => {
        const body = await req.json().catch(() => null);
        const email = body?.email;
        const password = body?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return json({ error: "invalid request" }, { status: 400 });
        }
        const result = await login(email, password);
        if ("error" in result) return json({ error: result.error }, { status: 401 });
        return json({ user: result.user }, { headers: { "Set-Cookie": result.cookie } });
      },
    },

    "/api/auth/reset-password": {
      POST: async (req) => {
        const body = await req.json().catch(() => null);
        const email = body?.email;
        const password = body?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return json({ error: "invalid request" }, { status: 400 });
        }
        const result = await resetPassword(email, password);
        if ("error" in result) return json({ error: result.error }, { status: 400 });
        return json({ user: result.user }, { headers: { "Set-Cookie": result.cookie } });
      },
    },

    "/api/auth/wallet/nonce": {
      POST: async (req) => {
        const body = await req.json().catch(() => null);
        const address = body?.address;
        const chain = body?.chain;
        if (typeof address !== "string" || !address || !isChain(chain)) {
          return json({ error: "invalid request" }, { status: 400 });
        }
        return json(createWalletNonce(address, chain));
      },
    },

    "/api/auth/wallet/verify": {
      POST: async (req) => {
        const body = await req.json().catch(() => null);
        const address = body?.address;
        const chain = body?.chain;
        const signature = body?.signature;
        if (typeof address !== "string" || !isChain(chain) || typeof signature !== "string") {
          return json({ error: "invalid request" }, { status: 400 });
        }
        const result = await verifyWallet(address, chain, signature);
        if ("error" in result) return json({ error: result.error }, { status: 401 });
        return json({ user: result.user }, { headers: { "Set-Cookie": result.cookie } });
      },
    },

    "/api/auth/logout": {
      POST: (req) => {
        logout(sessionToken(req));
        return json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie() } });
      },
    },

    "/api/auth/me": (req) => {
      const user = userFromRequest(req);
      return json({ user });
    },

    "/ws": (req) => {
      const url = new URL(req.url);
      const pair = url.searchParams.get("pair");
      if (!isSymbol(pair)) return new Response("unknown symbol", { status: 400 });
      const upgraded = server.upgrade(req, { data: { pair } });
      return upgraded ? undefined : new Response("upgrade failed", { status: 400 });
    },
  },

  websocket: {
    open(ws) {
      const { pair } = ws.data as { pair: string };
      ws.subscribe(pair);
    },
    message() {},
    close(ws) {
      const { pair } = ws.data as { pair: string };
      ws.unsubscribe(pair);
    },
  },

  development: {
    hmr: true,
    console: true,
  },
});

for (const symbol in engines) {
  engines[symbol]!.on((sym, event) => {
    server.publish(sym, JSON.stringify(event));
  });
}

console.log(`Listening on ${server.url}`);
