export function fmt(n: number, d = 2) {
  if (!Number.isFinite(n)) return "0.00";
  return n.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
}

export function fmtPrice(n: number) {
  if (!Number.isFinite(n)) return "0";
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1) return sign + fmt(abs, 2);
  if (abs >= 0.01) return sign + fmt(abs, 4);
  return sign + abs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 });
}

export function fmtCompact(n: number) {
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 2 }).format(n);
}

export function fmtPct(n: number) {
  return `${n >= 0 ? "+" : ""}${fmt(n, 2)}%`;
}

export function displayName(user: { email: string | null; wallet_address: string | null }) {
  if (user.email) return user.email;
  if (user.wallet_address) return `${user.wallet_address.slice(0, 6)}…${user.wallet_address.slice(-4)}`;
  return "account";
}
