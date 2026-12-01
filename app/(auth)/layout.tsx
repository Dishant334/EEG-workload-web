"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ThemeLamp from "../components/ThemeLamp";
import { useDark } from "../lib/theme";

// Same slide time as KnowledgeOS: swap the page just before the dark panel lands.
const SLIDE_HEAD_START_MS = 600;

const PANEL = {
  "sign-in": {
    title: "New to EEG Analysis?",
    text: "Create an account to analyze recordings and keep a history of your results.",
    button: "Create an account",
    to: "/sign-up",
    buttonClass: "border border-white/30 bg-white/10 text-white hover:bg-white/20",
  },
  "sign-up": {
    title: "Already a member?",
    text: "Sign in to pick up your analyses and past results where you left them.",
    button: "Sign in",
    to: "/sign-in",
    buttonClass: "bg-paper text-brand-950 hover:bg-white",
  },
} as const;

function Wave() {
  return (
    <svg viewBox="0 0 420 140" className="relative mx-auto my-4 w-full max-w-[420px]" fill="none" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M0 ${24 + i * 34} ${Array.from({ length: 14 }, (_, k) => `Q${15 + k * 30} ${24 + i * 34 + (k % 2 ? 16 : -16) * (1 - i * 0.18)} ${30 + k * 30} ${24 + i * 34}`).join(" ")}`}
          stroke={i === 1 ? "#f5b82e" : "#8eccc2"}
          strokeWidth="2"
          strokeLinecap="round"
          opacity={i === 1 ? 1 : 0.6}
        />
      ))}
    </svg>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { dark, toggle } = useDark();
  const routeMode = pathname.startsWith("/sign-up") ? "sign-up" : "sign-in";
  const [pending, setPending] = useState<"sign-in" | "sign-up" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mode = pending ?? routeMode;
  const panel = PANEL[mode];
  const signingUp = mode === "sign-up";

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  function switchPage() {
    if (pending) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return router.push(panel.to);
    setPending(panel.to === "/sign-up" ? "sign-up" : "sign-in");
    timer.current = setTimeout(() => {
      router.push(panel.to);
      setPending(null);
    }, SLIDE_HEAD_START_MS);
  }

  return (
    <div className="bg-graph-paper relative isolate flex min-h-screen items-center justify-center overflow-hidden p-4 text-ink">
      <ThemeLamp dark={dark} onToggle={toggle} />
      <div className="relative w-full max-w-[1040px]">
        <div className="relative grid w-full grid-cols-[minmax(0,1fr)] overflow-hidden rounded-3xl bg-surface shadow-xl shadow-brand-950/10 ring-1 ring-brand-300/40 md:min-h-[660px] md:grid-cols-2">
          {/* phone banner */}
          <div className="keep-light flex h-28 items-center gap-3 bg-brand-950 px-6 md:hidden">
            <span className="grid size-8 place-items-center rounded-full bg-brand-700 text-sm text-white">〰</span>
            <p className="font-display text-lg font-semibold text-white">EEG Analysis</p>
          </div>

          <div
            className={`relative z-0 flex min-w-0 items-center justify-center px-6 pb-10 pt-16 sm:px-12 md:pb-6 md:pt-14 md:row-start-1 ${
              routeMode === "sign-up" ? "md:col-start-2" : "md:col-start-1"
            }`}
          >
            <Link
              href="/"
              className="absolute left-5 top-3 inline-flex items-center gap-1.5 rounded-xl bg-surface px-3 py-1.5 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50 hover:text-ink sm:left-8 sm:top-4"
            >
              <span aria-hidden="true">←</span> Back to home
            </Link>
            <div className="w-full max-w-sm">{children}</div>
          </div>

          {/* sliding dark panel (desktop only) */}
          <aside
            className={`keep-light absolute inset-y-0 left-0 z-10 hidden w-1/2 flex-col justify-between bg-brand-950 p-10 text-white transition-transform duration-[650ms] ease-[cubic-bezier(0.65,0,0.35,1)] will-change-transform motion-reduce:transition-none md:flex ${
              signingUp ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <div className="relative flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-brand-700 text-sm text-white">〰</span>
              <span className="font-display text-xl font-semibold tracking-tight">EEG Analysis</span>
            </div>
            <Wave />
            <div key={mode} className="relative space-y-3">
              <h2 className="font-display text-3xl font-semibold tracking-tight">{panel.title}</h2>
              <p className="max-w-xs text-brand-200">{panel.text}</p>
              <button
                type="button"
                onClick={switchPage}
                className={`mt-2 inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 active:scale-[0.97] ${panel.buttonClass}`}
              >
                {panel.button} <span aria-hidden="true">→</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
