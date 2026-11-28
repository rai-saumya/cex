import React, { useState } from "react";
import { api } from "../lib/api";
import type { User } from "../lib/types";
import { Modal } from "./Modal";

type Mode = "signin" | "signup" | "forgot";

export function AuthModal({ onClose, onAuthed }: { onClose: () => void; onAuthed: (user: User) => void }) {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const path =
        mode === "signin" ? "/api/auth/login" : mode === "signup" ? "/api/auth/signup" : "/api/auth/reset-password";
      const data = await api.post<{ user: User }>(path, { email, password });
      onAuthed(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  const title = mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Reset password";

  return (
    <Modal onClose={onClose} title={title} width="w-80">
      {mode === "forgot" ? (
        <button
          onClick={() => {
            setMode("signin");
            setError(null);
          }}
          className="mb-4 text-xs text-neutral-400 hover:text-white underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
        >
          ← Back to sign in
        </button>
      ) : (
        <div className="flex rounded-md overflow-hidden mb-4 border border-neutral-800">
          <button
            onClick={() => setMode("signin")}
            className={`flex-1 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${mode === "signin" ? "bg-neutral-800 text-white" : "bg-neutral-900 text-neutral-500"}`}
          >
            Sign In
          </button>
          <button
            onClick={() => setMode("signup")}
            className={`flex-1 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${mode === "signup" ? "bg-neutral-800 text-white" : "bg-neutral-900 text-neutral-500"}`}
          >
            Sign Up
          </button>
        </div>
      )}

      {mode === "forgot" && (
        <p className="text-xs text-neutral-500 mb-3">
          This demo has no real email delivery, so you can reset your password directly here.
        </p>
      )}

      <label htmlFor="auth-email" className="block text-xs text-neutral-500 mb-1">
        Email
      </label>
      <input
        id="auth-email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        type="email"
        autoComplete="email"
        className="w-full mb-3 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      />

      <label htmlFor="auth-password" className="block text-xs text-neutral-500 mb-1">
        {mode === "forgot" ? "New password" : "Password"}
      </label>
      <input
        id="auth-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        type="password"
        autoComplete={mode === "signin" ? "current-password" : "new-password"}
        className="w-full mb-1 bg-neutral-900 border border-neutral-800 rounded px-2 py-1.5 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      />

      {mode === "signin" && (
        <button
          onClick={() => {
            setMode("forgot");
            setError(null);
          }}
          className="mb-3 text-xs text-neutral-400 hover:text-white underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
        >
          Forgot password?
        </button>
      )}
      {mode !== "signin" && <div className="mb-3" />}

      {error && (
        <p className="text-xs text-red-400 mb-3" role="alert">
          {error}
        </p>
      )}

      <button
        onClick={submit}
        disabled={submitting || !email || !password}
        className="w-full py-2 rounded font-medium text-sm bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e11]"
      >
        {mode === "signin" ? "Sign In" : mode === "signup" ? "Create Account" : "Reset Password"}
      </button>
    </Modal>
  );
}
