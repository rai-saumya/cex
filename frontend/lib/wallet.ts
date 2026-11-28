import type { User } from "./types";
import { api } from "./api";

export async function connectMetaMask(): Promise<User> {
  const ethereum = (window as any).ethereum;
  if (!ethereum) throw new Error("MetaMask not found — install the browser extension");

  const accounts: string[] = await ethereum.request({ method: "eth_requestAccounts" });
  const address = accounts[0];
  if (!address) throw new Error("no account returned by wallet");

  const { message } = await api.post<{ message: string }>("/api/auth/wallet/nonce", {
    address,
    chain: "evm",
  });

  const signature: string = await ethereum.request({
    method: "personal_sign",
    params: [message, address],
  });

  const { user } = await api.post<{ user: User }>("/api/auth/wallet/verify", {
    address,
    chain: "evm",
    signature,
  });
  return user;
}

export async function connectBackpack(): Promise<User> {
  const provider =
    (window as any).backpack?.solana ?? ((window as any).solana?.isBackpack ? (window as any).solana : null);
  if (!provider) throw new Error("Backpack not found — install the browser extension");

  const resp = await provider.connect();
  const address: string = (resp?.publicKey ?? provider.publicKey)?.toString();
  if (!address) throw new Error("no account returned by wallet");

  const { message } = await api.post<{ message: string }>("/api/auth/wallet/nonce", {
    address,
    chain: "solana",
  });

  const encoded = new TextEncoder().encode(message);
  const { signature } = await provider.signMessage(encoded, "utf8");
  const signatureB64 = btoa(String.fromCharCode(...new Uint8Array(signature)));

  const { user } = await api.post<{ user: User }>("/api/auth/wallet/verify", {
    address,
    chain: "solana",
    signature: signatureB64,
  });
  return user;
}
