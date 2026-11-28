import { Database } from "bun:sqlite";
import { join } from "node:path";

export const db = new Database(join(import.meta.dir, "..", "market.sqlite"));
db.exec("PRAGMA journal_mode = WAL;");

db.exec(`
  CREATE TABLE IF NOT EXISTS candles (
    pair TEXT NOT NULL,
    time INTEGER NOT NULL,
    open REAL NOT NULL,
    high REAL NOT NULL,
    low REAL NOT NULL,
    close REAL NOT NULL,
    volume REAL NOT NULL,
    PRIMARY KEY (pair, time)
  );

  CREATE TABLE IF NOT EXISTS trades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pair TEXT NOT NULL,
    price REAL NOT NULL,
    size REAL NOT NULL,
    side TEXT NOT NULL,
    time INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    pair TEXT NOT NULL,
    side TEXT NOT NULL,
    price REAL NOT NULL,
    size REAL NOT NULL,
    status TEXT NOT NULL,
    time INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password_hash TEXT,
    wallet_address TEXT UNIQUE,
    wallet_chain TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS wallet_nonces (
    address TEXT PRIMARY KEY,
    chain TEXT NOT NULL,
    nonce TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS balances (
    user_id INTEGER NOT NULL,
    asset TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, asset)
  );

  CREATE TABLE IF NOT EXISTS favorites (
    user_id INTEGER NOT NULL,
    symbol TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, symbol)
  );

  CREATE TABLE IF NOT EXISTS lending_positions (
    user_id INTEGER NOT NULL,
    asset TEXT NOT NULL,
    principal REAL NOT NULL DEFAULT 0,
    started_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, asset)
  );

  CREATE TABLE IF NOT EXISTS perp_positions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    pair TEXT NOT NULL,
    side TEXT NOT NULL,
    size REAL NOT NULL,
    leverage REAL NOT NULL,
    entry_price REAL NOT NULL,
    margin REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    exit_price REAL,
    pnl REAL,
    opened_at INTEGER NOT NULL,
    closed_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS points_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    reason TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS watchlists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS watchlist_items (
    watchlist_id INTEGER NOT NULL,
    symbol TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (watchlist_id, symbol)
  );
`);

export const stmts = {
  upsertCandle: db.prepare(`
    INSERT INTO candles (pair, time, open, high, low, close, volume)
    VALUES ($pair, $time, $open, $high, $low, $close, $volume)
    ON CONFLICT(pair, time) DO UPDATE SET
      high = excluded.high, low = excluded.low, close = excluded.close, volume = excluded.volume
  `),
  getCandles: db.prepare(
    `SELECT * FROM candles WHERE pair = $pair ORDER BY time DESC LIMIT $limit`
  ),
  getCandlesSince: db.prepare(
    `SELECT * FROM candles WHERE pair = $pair AND time >= $since ORDER BY time ASC`
  ),
  getCandlesRange: db.prepare(
    `SELECT * FROM candles WHERE pair = $pair AND time >= $since AND time < $until ORDER BY time ASC`
  ),
  insertTrade: db.prepare(
    `INSERT INTO trades (pair, price, size, side, time) VALUES ($pair, $price, $size, $side, $time) RETURNING *`
  ),
  getTrades: db.prepare(
    `SELECT * FROM trades WHERE pair = $pair ORDER BY time DESC LIMIT $limit`
  ),
  insertOrder: db.prepare(
    `INSERT INTO orders (user_id, pair, side, price, size, status, time) VALUES ($userId, $pair, $side, $price, $size, $status, $time) RETURNING *`
  ),
  getOrdersByUser: db.prepare(
    `SELECT * FROM orders WHERE user_id = $userId ORDER BY time DESC LIMIT $limit`
  ),

  insertUser: db.prepare(
    `INSERT INTO users (email, password_hash, created_at) VALUES ($email, $passwordHash, $createdAt) RETURNING id, email, wallet_address, wallet_chain, created_at`
  ),
  getUserByEmail: db.prepare(`SELECT * FROM users WHERE email = $email`),
  updatePasswordByEmail: db.prepare(
    `UPDATE users SET password_hash = $passwordHash WHERE email = $email`
  ),
  getUserById: db.prepare(
    `SELECT id, email, wallet_address, wallet_chain, created_at FROM users WHERE id = $id`
  ),

  insertWalletUser: db.prepare(
    `INSERT INTO users (wallet_address, wallet_chain, created_at) VALUES ($address, $chain, $createdAt) RETURNING id, email, wallet_address, wallet_chain, created_at`
  ),
  getUserByWallet: db.prepare(
    `SELECT id, email, wallet_address, wallet_chain, created_at FROM users WHERE wallet_address = $address`
  ),

  insertSession: db.prepare(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES ($token, $userId, $expiresAt)`
  ),
  getSession: db.prepare(`SELECT * FROM sessions WHERE token = $token`),
  deleteSession: db.prepare(`DELETE FROM sessions WHERE token = $token`),

  upsertNonce: db.prepare(`
    INSERT INTO wallet_nonces (address, chain, nonce, expires_at)
    VALUES ($address, $chain, $nonce, $expiresAt)
    ON CONFLICT(address) DO UPDATE SET chain = excluded.chain, nonce = excluded.nonce, expires_at = excluded.expires_at
  `),
  getNonce: db.prepare(`SELECT * FROM wallet_nonces WHERE address = $address`),
  deleteNonce: db.prepare(`DELETE FROM wallet_nonces WHERE address = $address`),

  getBalance: db.prepare(`SELECT * FROM balances WHERE user_id = $userId AND asset = $asset`),
  getBalances: db.prepare(`SELECT * FROM balances WHERE user_id = $userId AND amount > 0.00000001`),
  upsertBalance: db.prepare(`
    INSERT INTO balances (user_id, asset, amount) VALUES ($userId, $asset, $amount)
    ON CONFLICT(user_id, asset) DO UPDATE SET amount = amount + $amount
  `),

  getFavorites: db.prepare(`SELECT symbol FROM favorites WHERE user_id = $userId ORDER BY created_at ASC`),
  addFavorite: db.prepare(
    `INSERT OR IGNORE INTO favorites (user_id, symbol, created_at) VALUES ($userId, $symbol, $createdAt)`
  ),
  removeFavorite: db.prepare(`DELETE FROM favorites WHERE user_id = $userId AND symbol = $symbol`),

  getLendingPosition: db.prepare(
    `SELECT * FROM lending_positions WHERE user_id = $userId AND asset = $asset`
  ),
  getLendingPositions: db.prepare(
    `SELECT * FROM lending_positions WHERE user_id = $userId AND principal > 0.00000001`
  ),
  upsertLendingPosition: db.prepare(`
    INSERT INTO lending_positions (user_id, asset, principal, started_at)
    VALUES ($userId, $asset, $principal, $startedAt)
    ON CONFLICT(user_id, asset) DO UPDATE SET principal = $principal, started_at = $startedAt
  `),

  insertPerpPosition: db.prepare(`
    INSERT INTO perp_positions (user_id, pair, side, size, leverage, entry_price, margin, status, opened_at)
    VALUES ($userId, $pair, $side, $size, $leverage, $entryPrice, $margin, 'open', $openedAt)
    RETURNING *
  `),
  getOpenPerpPositions: db.prepare(
    `SELECT * FROM perp_positions WHERE user_id = $userId AND status = 'open' ORDER BY opened_at DESC`
  ),
  getPerpPosition: db.prepare(`SELECT * FROM perp_positions WHERE id = $id AND user_id = $userId`),
  getClosedPerpPositions: db.prepare(
    `SELECT * FROM perp_positions WHERE user_id = $userId AND status = 'closed' ORDER BY closed_at DESC LIMIT $limit`
  ),
  closePerpPosition: db.prepare(`
    UPDATE perp_positions SET status = 'closed', exit_price = $exitPrice, pnl = $pnl, closed_at = $closedAt
    WHERE id = $id
  `),

  insertPointsEntry: db.prepare(
    `INSERT INTO points_ledger (user_id, amount, reason, created_at) VALUES ($userId, $amount, $reason, $createdAt)`
  ),
  getPointsBalance: db.prepare(
    `SELECT COALESCE(SUM(amount), 0) AS balance FROM points_ledger WHERE user_id = $userId`
  ),
  getPointsHistory: db.prepare(
    `SELECT * FROM points_ledger WHERE user_id = $userId ORDER BY created_at DESC LIMIT $limit`
  ),

  insertWatchlist: db.prepare(
    `INSERT INTO watchlists (user_id, name, created_at) VALUES ($userId, $name, $createdAt) RETURNING *`
  ),
  getWatchlists: db.prepare(`SELECT * FROM watchlists WHERE user_id = $userId ORDER BY created_at ASC`),
  getWatchlist: db.prepare(`SELECT * FROM watchlists WHERE id = $id AND user_id = $userId`),
  deleteWatchlist: db.prepare(`DELETE FROM watchlists WHERE id = $id AND user_id = $userId`),
  deleteWatchlistItems: db.prepare(`DELETE FROM watchlist_items WHERE watchlist_id = $watchlistId`),

  addWatchlistItem: db.prepare(`
    INSERT OR IGNORE INTO watchlist_items (watchlist_id, symbol, created_at) VALUES ($watchlistId, $symbol, $createdAt)
  `),
  removeWatchlistItem: db.prepare(
    `DELETE FROM watchlist_items WHERE watchlist_id = $watchlistId AND symbol = $symbol`
  ),
  getWatchlistItems: db.prepare(
    `SELECT symbol FROM watchlist_items WHERE watchlist_id = $watchlistId ORDER BY created_at ASC`
  ),
};
