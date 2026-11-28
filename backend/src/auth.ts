import { verifyMessage } from "viem";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { stmts } from "./db";

export type WalletChain = "evm" | "solana";
export type User = {
  id: number;
  email: string | null;
  wallet_address: string | null;
  wallet_chain: WalletChain | null;
  created_at: number;
};
export type SessionRow = { token: string; user_id: number; expires_at: number };

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const NONCE_TTL_MS = 5 * 60 * 1000;
const COOKIE_NAME = "session";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.get("cookie");
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sessionCookie(token: string, maxAgeSeconds: number) {
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function signup(email: string, password: string) {
  email = email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "invalid email" as const };
  if (password.length < 8) return { error: "password must be at least 8 characters" as const };
  if (stmts.getUserByEmail.get({ $email: email })) return { error: "email already registered" as const };

  const password_hash = await Bun.password.hash(password);
  const user = stmts.insertUser.get({
    $email: email,
    $passwordHash: password_hash,
    $createdAt: Date.now(),
  }) as User;

  return { user, ...createSession(user.id) };
}

export async function login(email: string, password: string) {
  email = email.trim().toLowerCase();
  const row = stmts.getUserByEmail.get({ $email: email }) as (User & { password_hash: string }) | null;
  if (!row) return { error: "invalid email or password" as const };

  const valid = await Bun.password.verify(password, row.password_hash);
  if (!valid) return { error: "invalid email or password" as const };

  const user: User = {
    id: row.id,
    email: row.email,
    wallet_address: row.wallet_address,
    wallet_chain: row.wallet_chain,
    created_at: row.created_at,
  };
  return { user, ...createSession(user.id) };
}

export async function resetPassword(email: string, password: string) {
  email = email.trim().toLowerCase();
  if (password.length < 8) return { error: "password must be at least 8 characters" as const };
  const row = stmts.getUserByEmail.get({ $email: email }) as User | null;
  if (!row) return { error: "no account found for that email" as const };

  const password_hash = await Bun.password.hash(password);
  stmts.updatePasswordByEmail.run({ $email: email, $passwordHash: password_hash });
  return { user: row, ...createSession(row.id) };
}

function createSession(userId: number) {
  const token = crypto.randomUUID();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  stmts.insertSession.run({ $token: token, $userId: userId, $expiresAt: expiresAt });
  return { cookie: sessionCookie(token, SESSION_TTL_MS / 1000) };
}

export function logout(token: string | undefined) {
  if (token) stmts.deleteSession.run({ $token: token });
}

export function userFromRequest(req: Request): User | null {
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token) return null;

  const session = stmts.getSession.get({ $token: token }) as SessionRow | null;
  if (!session || session.expires_at < Date.now()) return null;

  return (stmts.getUserById.get({ $id: session.user_id }) as User) ?? null;
}

export function sessionToken(req: Request): string | undefined {
  return parseCookies(req)[COOKIE_NAME];
}

function normalizeAddress(address: string, chain: WalletChain) {
  return chain === "evm" ? address.toLowerCase() : address;
}

function buildSignInMessage(address: string, chain: WalletChain, nonce: string, issuedAt: string) {
  const network = chain === "evm" ? "Ethereum" : "Solana";
  return [
    `cex-typescipt wants you to sign in with your ${network} account:`,
    address,
    "",
    `Nonce: ${nonce}`,
    `Issued At: ${issuedAt}`,
  ].join("\n");
}

export function createWalletNonce(address: string, chain: WalletChain) {
  const normalized = normalizeAddress(address, chain);
  const nonce = crypto.randomUUID();
  const message = buildSignInMessage(normalized, chain, nonce, new Date().toISOString());
  stmts.upsertNonce.run({
    $address: normalized,
    $chain: chain,
    $nonce: message,
    $expiresAt: Date.now() + NONCE_TTL_MS,
  });
  return { message };
}

export async function verifyWallet(address: string, chain: WalletChain, signature: string) {
  const normalized = normalizeAddress(address, chain);
  const row = stmts.getNonce.get({ $address: normalized }) as
    | { address: string; chain: string; nonce: string; expires_at: number }
    | null;

  if (!row || row.chain !== chain) return { error: "request a new sign-in challenge" as const };
  if (row.expires_at < Date.now()) {
    stmts.deleteNonce.run({ $address: normalized });
    return { error: "sign-in challenge expired, try again" as const };
  }

  stmts.deleteNonce.run({ $address: normalized });
  const message = row.nonce;

  let verified = false;
  try {
    if (chain === "evm") {
      verified = await verifyMessage({
        address: normalized as `0x${string}`,
        message,
        signature: signature as `0x${string}`,
      });
    } else {
      const sigBytes = Uint8Array.from(Buffer.from(signature, "base64"));
      const msgBytes = new TextEncoder().encode(message);
      const pubKeyBytes = bs58.decode(normalized);
      verified = nacl.sign.detached.verify(msgBytes, sigBytes, pubKeyBytes);
    }
  } catch {
    verified = false;
  }

  if (!verified) return { error: "signature verification failed" as const };

  let user = stmts.getUserByWallet.get({ $address: normalized }) as User | null;
  if (!user) {
    user = stmts.insertWalletUser.get({
      $address: normalized,
      $chain: chain,
      $createdAt: Date.now(),
    }) as User;
  }

  return { user, ...createSession(user.id) };
}
