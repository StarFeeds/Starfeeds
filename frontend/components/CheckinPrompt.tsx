"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api/client";

/** A nudge on the home feed until this week's check-in is done. */
export function CheckinPrompt() {
  const [due, setDue] = useState(false);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    api.checkins
      .mine()
      .then((d) => {
        setDue(d.current === null);
        setStreak(d.streak);
      })
      .catch(() => {});
  }, []);

  if (!due) return null;

  return (
    <Link
      href="/checkin"
      className="flex items-center gap-3 bg-white rounded-2xl border border-primary-200 shadow-xs px-4 py-3 hover:bg-primary-50 transition"
    >
      <span className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
        <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-bold text-neutral-900">Time for your weekly check-in</span>
        <span className="block text-xs text-neutral-600">
          {streak > 0 ? `Keep your ${streak}-week streak going. ` : ""}What did you ship? It takes a minute.
        </span>
      </span>
      <span className="text-sm font-semibold text-primary-700 flex-shrink-0">Check in →</span>
    </Link>
  );
}
