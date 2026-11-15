"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api/client";
import type { AdminCheckin, CheckinSummary } from "@/lib/api/types";

function weekStart(week: string): string {
  const d = new Date(`${week}T12:00:00`);
  return Number.isNaN(d.getTime()) ? week : d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-4">
      <p className="text-2xl font-bold text-neutral-900">{value}</p>
      <p className="text-xs text-neutral-500 mt-0.5">{label}</p>
    </div>
  );
}

export default function AdminCheckinsPage() {
  const [summary, setSummary] = useState<CheckinSummary | null>(null);
  const [week, setWeek] = useState<string | null>(null);
  const [entries, setEntries] = useState<AdminCheckin[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.admin
      .checkinSummary(12)
      .then((s) => {
        setSummary(s);
        setWeek(s.week);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load check-ins"));
  }, []);

  useEffect(() => {
    if (!week) return;
    api.admin
      .checkins(week)
      .then(setEntries)
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load check-ins"));
  }, [week]);

  const download = async () => {
    try {
      await api.admin.checkinSummary(1); // refreshes the login token if needed
      const blob = await api.admin.exportCheckins();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "likeminds-checkins.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't download the check-ins");
    }
  };

  const thisWeek = summary?.weeks[0];
  const rate = thisWeek && thisWeek.members > 0 ? Math.round((thisWeek.checked_in / thisWeek.members) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-neutral-900">Weekly check-ins</h1>
          <p className="text-sm text-neutral-600">Private to each member. Only admins see this page.</p>
        </div>
        <button
          onClick={download}
          className="h-10 px-4 rounded-full border border-neutral-300 bg-white text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
        >
          Download CSV
        </button>
      </div>
      {error && <p className="text-sm text-destructive-500">{error}</p>}

      {summary && thisWeek && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat label={`checked in this week (${rate}% of members)`} value={thisWeek.checked_in} />
            <Stat label="builders who have ever checked in" value={summary.builders_ever} />
            <Stat label="on a 4+ week streak" value={summary.streak_4_plus} />
            <Stat label="check-ins all time" value={summary.total_checkins} />
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-neutral-500 border-b border-neutral-200">
                  <th className="px-4 py-2">Week of</th>
                  <th className="px-4 py-2">Checked in</th>
                  <th className="px-4 py-2">Members</th>
                  <th className="px-4 py-2">Rate</th>
                  <th className="px-4 py-2">Blocked</th>
                </tr>
              </thead>
              <tbody>
                {summary.weeks.map((w) => (
                  <tr
                    key={w.week}
                    onClick={() => setWeek(w.week)}
                    className={`border-b border-neutral-100 last:border-0 cursor-pointer hover:bg-neutral-50 ${
                      w.week === week ? "bg-primary-50" : ""
                    }`}
                  >
                    <td className="px-4 py-2 font-semibold text-neutral-900 whitespace-nowrap">{weekStart(w.week)}</td>
                    <td className="px-4 py-2">{w.checked_in}</td>
                    <td className="px-4 py-2">{w.members}</td>
                    <td className="px-4 py-2">{w.members > 0 ? `${Math.round((w.checked_in / w.members) * 100)}%` : "–"}</td>
                    <td className="px-4 py-2">{w.blocked}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {week && (
        <div className="space-y-3">
          <h2 className="font-bold text-neutral-900">Check-ins, week of {weekStart(week)}</h2>
          {entries === null ? (
            <p className="text-sm text-neutral-500">Loading…</p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-neutral-500">No check-ins this week yet.</p>
          ) : (
            entries.map((c) => (
              <div key={`${c.user.id}-${c.week}`} className="bg-white rounded-2xl border border-neutral-200 p-4 text-sm">
                <Link href={`/u/${c.user.username}`} className="font-semibold text-neutral-900 hover:text-primary-700">
                  {c.user.full_name} <span className="font-normal text-neutral-500">@{c.user.username}</span>
                </Link>
                <p className="mt-2 text-neutral-800 whitespace-pre-line">
                  <b className="text-neutral-500 text-xs">SHIPPED </b>
                  {c.shipped}
                </p>
                {c.blocker && (
                  <p className="mt-1 text-neutral-800 whitespace-pre-line">
                    <b className="text-amber-600 text-xs">BLOCKED </b>
                    {c.blocker}
                  </p>
                )}
                {c.next_step && (
                  <p className="mt-1 text-neutral-800 whitespace-pre-line">
                    <b className="text-neutral-500 text-xs">NEXT </b>
                    {c.next_step}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
