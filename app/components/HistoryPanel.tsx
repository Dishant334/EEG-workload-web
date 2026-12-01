"use client";

import { useEffect, useState } from "react";
import type { Level } from "../lib/api";

export interface HistoryItem {
  id: string;
  createdAt: string;
  fileName: string;
  dominantWorkload: Level;
  levelPercentages: Record<string, number>;
  durationSeconds: number | null;
  usableWindows: number | null;
  totalWindows: number | null;
  avgQuality: number | null;
  avgConfidence: number | null;
  avgThetaAlpha: number | null;
  calibrated: boolean;
}

const CHIP: Record<Level, string> = {
  low: "bg-brand-100 text-brand-800",
  medium: "bg-amber-100 text-amber-900",
  high: "bg-orange-100 text-orange-900",
  unusable: "bg-stone-100 text-stone-600",
};
// level percentages from the API are already 0-100; quality is 0-1.
const level = (v?: number | null) => (v === null || v === undefined ? "–" : `${Math.round(v)}%`);
const quality = (v?: number | null) => (v === null || v === undefined ? "–" : `${Math.round(v * 100)}%`);

// `refreshKey` changes whenever a new result was saved, which reloads the list.
export default function HistoryPanel({ refreshKey }: { refreshKey: number }) {
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/history", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((rows: HistoryItem[]) => {
        if (!alive) return;
        setItems(rows);
        setError(false);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  const remove = async (id: string) => {
    setItems((cur) => cur?.filter((i) => i.id !== id) ?? null);
    await fetch(`/api/history?id=${id}`, { method: "DELETE" }).catch(() => {});
  };

  return (
    <section className="mt-10 rounded-2xl border border-stone-200 bg-surface p-5 sm:p-7">
      <h2 className="font-display text-2xl font-semibold tracking-tight">Your history</h2>
      <p className="mt-1 text-sm text-stone-600">Results of your previous analyses. Only the results are saved, never the EEG files.</p>

      {error && <p className="mt-5 text-sm text-red-700">Could not load your history. Please refresh.</p>}
      {!error && items === null && <p className="mt-5 text-sm text-stone-500">Loading…</p>}
      {items?.length === 0 && <p className="mt-5 text-sm text-stone-500">No analyses yet. Upload a recording above and its result will appear here.</p>}

      {!!items?.length && (
        <ul className="mt-5 divide-y divide-stone-200">
          {items.map((h) => (
            <li key={h.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3.5">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate text-sm font-semibold">{h.fileName}</p>
                <p className="text-xs text-stone-500">
                  {new Date(h.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${CHIP[h.dominantWorkload] ?? CHIP.unusable}`}>
                {h.dominantWorkload}
              </span>
              <p className="text-xs text-stone-600">
                L {level(h.levelPercentages.low)} · M {level(h.levelPercentages.medium)} · H {level(h.levelPercentages.high)}
              </p>
              <p className="text-xs text-stone-500">
                {h.durationSeconds !== null ? `${Math.round(h.durationSeconds)}s · ` : ""}
                {h.usableWindows ?? "–"}/{h.totalWindows ?? "–"} windows · quality {quality(h.avgQuality)}
              </p>
              <button onClick={() => remove(h.id)} aria-label={`Delete ${h.fileName} from history`} className="text-xs text-stone-500 hover:text-red-700">
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
