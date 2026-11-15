"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ListSkeleton } from "@/components/Skeleton";
import { api } from "@/lib/api/client";
import { Checkin, MyCheckins } from "@/lib/api/types";

const fieldCls =
  "w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition";

/** "Nov 9", from a YYYY-MM-DD week start. */
function weekStart(week: string): string {
  const d = new Date(`${week}T12:00:00`);
  return Number.isNaN(d.getTime()) ? week : d.toLocaleDateString([], { day: "numeric", month: "short" });
}

function Answers({ c }: { c: Checkin }) {
  return (
    <dl className="space-y-2 text-sm">
      <div>
        <dt className="text-xs font-semibold text-neutral-500">Shipped</dt>
        <dd className="text-neutral-800 whitespace-pre-line">{c.shipped}</dd>
      </div>
      {c.blocker && (
        <div>
          <dt className="text-xs font-semibold text-amber-600">Blocked on</dt>
          <dd className="text-neutral-800 whitespace-pre-line">{c.blocker}</dd>
        </div>
      )}
      {c.next_step && (
        <div>
          <dt className="text-xs font-semibold text-neutral-500">Next</dt>
          <dd className="text-neutral-800 whitespace-pre-line">{c.next_step}</dd>
        </div>
      )}
    </dl>
  );
}

function CheckinForm({ initial, onSaved, onCancel }: { initial: Checkin | null; onSaved: () => void; onCancel?: () => void }) {
  const [shipped, setShipped] = useState(initial?.shipped ?? "");
  const [blocker, setBlocker] = useState(initial?.blocker ?? "");
  const [nextStep, setNextStep] = useState(initial?.next_step ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipped.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.checkins.save({ shipped, blocker, next_step: nextStep });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your check-in");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <label className="block">
        <span className="text-sm font-semibold text-neutral-700">What did you ship? *</span>
        <textarea
          required
          rows={3}
          maxLength={1000}
          value={shipped}
          onChange={(e) => setShipped(e.target.value)}
          className={`${fieldCls} mt-1.5`}
          placeholder="Anything counts: a feature, a customer call, a design, a decision"
        />
      </label>
      <label className="block">
        <span className="text-sm font-semibold text-neutral-700">What&apos;s blocking you?</span>
        <textarea
          rows={2}
          maxLength={1000}
          value={blocker}
          onChange={(e) => setBlocker(e.target.value)}
          className={`${fieldCls} mt-1.5`}
          placeholder="e.g. Can't find a designer, stuck on payments"
        />
      </label>
      <label className="block">
        <span className="text-sm font-semibold text-neutral-700">What&apos;s next?</span>
        <textarea
          rows={2}
          maxLength={1000}
          value={nextStep}
          onChange={(e) => setNextStep(e.target.value)}
          className={`${fieldCls} mt-1.5`}
          placeholder="Your goal for next week"
        />
      </label>
      {error && <p className="text-sm text-destructive-500">{error}</p>}
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={saving || !shipped.trim()}
          className="h-11 px-6 rounded-full bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white text-sm font-semibold"
        >
          {saving ? "Saving…" : initial ? "Save changes" : "Check in"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="h-11 px-4 rounded-full text-sm font-semibold text-neutral-600 hover:bg-neutral-100">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default function CheckinPage() {
  const [data, setData] = useState<MyCheckins | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const load = useCallback(() => {
    api.checkins
      .mine()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load your check-ins"));
  }, []);

  useEffect(load, [load]);

  if (!data) {
    return (
      <AppShell>
        {error ? <p className="text-sm text-destructive-500 px-1">{error}</p> : <ListSkeleton />}
      </AppShell>
    );
  }

  const { current } = data;

  return (
    <AppShell>
      <section className="bg-white rounded-2xl border border-neutral-200 shadow-xs p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-primary-700">Weekly check-in</p>
            <h1 className="mt-1 text-xl font-bold text-neutral-900">Week of {weekStart(data.week)}</h1>
          </div>
          {data.streak > 0 && (
            <div className="text-right flex-shrink-0">
              <p className="text-2xl font-bold text-neutral-900">🔥 {data.streak}</p>
              <p className="text-xs text-neutral-500">{data.streak === 1 ? "week" : "weeks"} in a row</p>
            </div>
          )}
        </div>
        <p className="mt-2 text-xs text-neutral-500 flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          Private. Only you and the LikeMinds team can see your check-ins.
        </p>

        <div className="mt-5">
          {current && !editing ? (
            <>
              {justSaved && (
                <p className="mb-3 px-3 py-2 rounded-lg bg-success-500/10 text-sm text-success-500 font-semibold">
                  Checked in. See you next week.
                </p>
              )}
              <div className="border border-neutral-200 rounded-xl p-4">
                <Answers c={current} />
              </div>
              <button
                onClick={() => {
                  setEditing(true);
                  setJustSaved(false);
                }}
                className="mt-3 text-sm font-semibold text-primary-700 hover:text-primary-600"
              >
                Edit this week&apos;s check-in
              </button>
            </>
          ) : (
            <CheckinForm
              key={current?.updated_at ?? "new"}
              initial={current}
              onSaved={() => {
                setEditing(false);
                setJustSaved(true);
                load();
              }}
              onCancel={current ? () => setEditing(false) : undefined}
            />
          )}
        </div>
      </section>

      {data.history.length > 0 && (
        <section className="bg-white rounded-2xl border border-neutral-200 shadow-xs p-5 sm:p-6">
          <h2 className="font-bold text-neutral-900">Past weeks</h2>
          <ul className="mt-3 space-y-3">
            {data.history.map((c) => (
              <li key={c.week} className="border border-neutral-200 rounded-xl p-4">
                <p className="text-xs font-bold text-neutral-500 mb-2">Week of {weekStart(c.week)}</p>
                <Answers c={c} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </AppShell>
  );
}
