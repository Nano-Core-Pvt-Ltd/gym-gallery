"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { prettyDate, weekdayShort } from "@/lib/date";
import type { MealType, Summary } from "@/lib/types";
import { IconBody, IconCheck, IconCompare, IconPlus } from "./icons";
import { Card, EmptyState, SectionHeader, Stat } from "./ui";

const MEAL_LABELS: { type: MealType; label: string }[] = [
  { type: "breakfast", label: "Breakfast" },
  { type: "lunch", label: "Lunch" },
  { type: "dinner", label: "Dinner" },
];

export default function DashboardView() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/summary")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((data: Summary) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <EmptyState
        title="Could not load your dashboard"
        hint="Pull to refresh or try again in a moment."
      />
    );
  }

  if (!summary) {
    return (
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-3xl border border-line bg-surface/60" />
        <div className="h-28 animate-pulse rounded-3xl border border-line bg-surface/60" />
        <div className="h-24 animate-pulse rounded-3xl border border-line bg-surface/60" />
      </div>
    );
  }

  const mealsLogged = MEAL_LABELS.filter(({ type }) => summary.mealsToday[type]).length;
  const maxCount = Math.max(1, ...summary.last7.map((day) => day.count));

  return (
    <div className="animate-rise space-y-5 pt-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          {prettyDate(summary.today)}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          {mealsLogged === 3 ? "All meals logged — nice work." : `Let's log today's meals`}
        </h1>
      </div>

      <Card>
        <SectionHeader
          title="Today's meals"
          hint={`${mealsLogged} of 3 logged`}
          action={
            <Link
              href="/meals"
              className="rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-muted transition hover:text-ink"
            >
              Open
            </Link>
          }
        />
        <div className="grid grid-cols-3 gap-2.5">
          {MEAL_LABELS.map(({ type, label }) => {
            const done = summary.mealsToday[type];
            return (
              <Link
                key={type}
                href="/meals"
                className={`flex flex-col items-start gap-2 rounded-2xl border p-3 transition active:scale-[0.98] ${
                  done
                    ? "border-accent/30 bg-accent/12"
                    : "border-line bg-surface-2/50 hover:bg-surface-2"
                }`}
              >
                <span
                  className={`grid size-8 place-items-center rounded-xl ${
                    done ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted"
                  }`}
                >
                  {done ? <IconCheck className="size-4" /> : <IconPlus className="size-4" />}
                </span>
                <span className="text-xs font-semibold text-ink">{label}</span>
              </Link>
            );
          })}
        </div>
      </Card>

      <Card>
        <SectionHeader
          title="This week's progress photo"
          hint={summary.weekLabel}
          action={
            <Link
              href="/body"
              className="rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-muted transition hover:text-ink"
            >
              Body
            </Link>
          }
        />
        <Link
          href="/body"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2/50 p-4 transition hover:bg-surface-2 active:scale-[0.99]"
        >
          <span
            className={`grid size-11 place-items-center rounded-2xl ${
              summary.bodyThisWeek > 0 ? "bg-accent/15 text-accent" : "bg-surface-2 text-muted"
            }`}
          >
            <IconBody className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">
              {summary.bodyThisWeek > 0
                ? `${summary.bodyThisWeek} photo${summary.bodyThisWeek > 1 ? "s" : ""} uploaded`
                : "No photo yet this week"}
            </p>
            <p className="text-xs text-muted">
              {summary.bodyThisWeek > 0
                ? "Tap to review or add more angles"
                : "Weekend check-in — capture front, side and back"}
            </p>
          </div>
        </Link>
      </Card>

      <div className="grid grid-cols-3 gap-2.5">
        <Stat label="Day streak" value={summary.streak} />
        <Stat label="Days tracked" value={summary.totals.trackedDays} />
        <Stat label="Photos" value={summary.totals.bodyPhotos} />
      </div>

      <Card>
        <SectionHeader
          title="Last 7 days"
          hint={`${summary.totals.meals} meals logged in total`}
        />
        <div className="flex items-end justify-between gap-2 pt-1">
          {summary.last7.map((day) => (
            <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-24 w-full items-end justify-center rounded-xl bg-surface-2/50 p-1">
                <div
                  className="w-full rounded-lg bg-gradient-to-t from-accent-2/70 to-accent transition-all"
                  style={{ height: `${Math.max(8, (day.count / maxCount) * 100)}%` }}
                  title={`${day.count} of 3 meals`}
                />
              </div>
              <span className="text-[11px] text-muted">{weekdayShort(day.date)}</span>
            </div>
          ))}
        </div>
      </Card>

      <Link
        href="/compare"
        className="flex items-center justify-between rounded-3xl border border-accent/25 bg-accent/10 p-4 transition hover:bg-accent/15 active:scale-[0.99]"
      >
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-accent text-accent-ink">
            <IconCompare className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Compare your progress</p>
            <p className="text-xs text-muted">Put any two weeks side by side</p>
          </div>
        </div>
        <span className="text-accent">→</span>
      </Link>
    </div>
  );
}
