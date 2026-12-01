"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Analyzer from "../components/Analyzer";
import HistoryPanel from "../components/HistoryPanel";
import ThemeLamp from "../components/ThemeLamp";
import type { PredictResponse } from "../lib/api";
import { authClient } from "../lib/auth-client";
import { useDark } from "../lib/theme";

const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null && Number.isFinite(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

// A standalone app screen for signed-in users: a slim bar, the analysis workspace and the user's history.
export default function DashboardPage() {
  const { dark, toggle } = useDark();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!isPending && !session) router.replace("/sign-in");
  }, [isPending, session, router]);

  // Save only the summary of the result (never the uploaded file), then reload the history list.
  const saveResult = async (res: PredictResponse, fileName: string) => {
    const usable = res.predictions.filter((p) => p.workload !== "unusable");
    const s = res.session_summary;
    try {
      await fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName,
          dominantWorkload: s.dominant_workload,
          levelPercentages: s.level_percentages,
          durationSeconds: s.duration_seconds,
          totalWindows: s.total_windows,
          usableWindows: s.usable_windows,
          avgQuality: s.avg_quality_score,
          avgConfidence: avg(usable.map((p) => p.confidence)),
          avgThetaAlpha: avg(usable.map((p) => p.theta_alpha_ratio)),
          calibrated: res.calibrated,
        }),
      });
      setRefreshKey((k) => k + 1);
    } catch {}
  };

  const signOut = async () => {
    await authClient.signOut();
    router.replace("/");
  };

  if (!session) return <main className="grid min-h-screen place-items-center bg-graph-paper text-sm text-stone-500">Loading…</main>;

  return (
    <main className="min-h-screen bg-graph-paper text-ink">
      <ThemeLamp dark={dark} onToggle={toggle} />

      <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-10">
        <div className="flex flex-wrap items-center gap-3 pr-20">
          <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-surface px-4 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-300 hover:text-ink">
            <span aria-hidden="true">←</span> Home
          </Link>
          <span className="text-xs text-stone-600">{session.user.name || session.user.email}</span>
          <button onClick={signOut} className="rounded-full border border-stone-200 bg-surface px-4 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-300 hover:text-ink">
            Sign out
          </button>
        </div>

        <div className="mt-8 border-b border-stone-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-ink">Cognitive Monitoring Dashboard</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Mental Workload Analysis</h1>
          <p className="mt-2 max-w-2xl text-stone-600">Upload your EEG data to see mental workload, signal quality and trends over time.</p>
        </div>

        <div className="mt-8">
          <Analyzer onLevel={() => {}} onResult={saveResult} />
        </div>

        <HistoryPanel refreshKey={refreshKey} />
      </div>
    </main>
  );
}
