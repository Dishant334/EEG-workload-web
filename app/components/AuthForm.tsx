"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "../lib/auth-client";

const input =
  "mt-1.5 w-full rounded-xl border border-stone-300 bg-surface px-4 py-2.5 text-sm text-ink outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20";

export default function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signUp = mode === "sign-up";

  // Already signed in (e.g. just finished signing up): go straight to the dashboard.
  useEffect(() => {
    if (session) router.replace("/dashboard");
  }, [session, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = signUp
      ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
      : await authClient.signIn.email({ email: email.trim(), password });
    if (error) {
      setError(error.message || "Something went wrong. Please try again.");
      setBusy(false);
      return;
    }
    router.replace("/dashboard");
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{signUp ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-1.5 text-sm text-stone-600">
          {signUp ? "Sign up to analyze EEG recordings and track your results." : "Sign in to open your dashboard and history."}
        </p>
      </div>

      {signUp && (
        <label className="block text-sm font-medium">
          Name
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" placeholder="Your name" />
        </label>
      )}
      <label className="block text-sm font-medium">
        Email
        <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input
          className={input}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          autoComplete={signUp ? "new-password" : "current-password"}
          placeholder={signUp ? "At least 8 characters" : "Your password"}
        />
      </label>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      <button
        disabled={busy}
        className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-paper transition hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
      >
        {busy ? "Please wait…" : signUp ? "Sign up" : "Sign in"}
      </button>

      <p className="text-center text-sm text-stone-600 md:hidden">
        {signUp ? "Already a member? " : "New here? "}
        <Link href={signUp ? "/sign-in" : "/sign-up"} className="font-semibold text-accent-ink underline">
          {signUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
