"use client";

import { useEffect, useState } from "react";

import { formatWeight, prettyDate, weekLabel } from "@/lib/date";
import { groupByWeek, imageUrl, type BodyPhoto, type WeekGroup } from "@/lib/types";
import { IconCompare } from "./icons";
import Lightbox from "./Lightbox";
import { Card, EmptyState, SectionHeader } from "./ui";

const POSE_ORDER = ["front", "side", "back"];

export default function CompareView() {
  const [photos, setPhotos] = useState<BodyPhoto[] | null>(null);
  const [aKey, setAKey] = useState<string | null>(null);
  const [bKey, setBKey] = useState<string | null>(null);
  const [viewing, setViewing] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/body")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((data: { photos: BodyPhoto[] }) => {
        if (!cancelled) setPhotos(data.photos);
      })
      .catch(() => {
        if (!cancelled) setPhotos([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (photos === null) {
    return (
      <div className="space-y-4 pt-2">
        <div className="h-24 animate-pulse rounded-3xl border border-line bg-surface/60" />
        <div className="h-64 animate-pulse rounded-3xl border border-line bg-surface/60" />
      </div>
    );
  }

  const groups = groupByWeek(photos, weekLabel);

  if (groups.length < 2) {
    return (
      <div className="animate-rise space-y-4 pt-2">
        <Header />
        <EmptyState
          title="Not enough weeks to compare yet"
          hint="Upload progress photos on at least two weekends."
          icon={<IconCompare className="size-6" />}
        />
      </div>
    );
  }

  const effectiveB = bKey ?? groups[0].week_key;
  const effectiveA = aKey ?? (groups[1]?.week_key ?? groups[0].week_key);
  const groupA = groups.find((group) => group.week_key === effectiveA) ?? groups[1];
  const groupB = groups.find((group) => group.week_key === effectiveB) ?? groups[0];

  const poses = collectPoses(groupA, groupB);
  const weightA = latestWeight(groupA);
  const weightB = latestWeight(groupB);
  const delta = weightA !== null && weightB !== null ? weightB - weightA : null;

  return (
    <div className="animate-rise space-y-4 pt-2">
      <Header />

      <Card className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-3">
          <WeekSelect
            label="Before"
            value={groupA.week_key}
            groups={groups}
            onChange={setAKey}
            tone="muted"
          />
          <WeekSelect
            label="After"
            value={groupB.week_key}
            groups={groups}
            onChange={setBKey}
            tone="accent"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-surface-2/40 p-3 text-center">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">Before weight</p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-ink">
              {weightA !== null ? formatWeight(weightA) : "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">After weight</p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-ink">
              {weightB !== null ? formatWeight(weightB) : "—"}
            </p>
          </div>
          {delta !== null ? (
            <p className="col-span-2 text-xs font-semibold">
              <span className={delta <= 0 ? "text-accent" : "text-amber-300"}>
                {delta > 0 ? "+" : ""}
                {formatWeight(Math.abs(delta) === 0 ? 0 : Number(delta.toFixed(1)))}
              </span>{" "}
              <span className="text-muted">change across {spanBetween(groupA, groupB)}</span>
            </p>
          ) : null}
        </div>
      </Card>

      <Card className="p-4">
        <SectionHeader
          title="Side by side"
          hint={`Comparing ${poses.length} pose${poses.length > 1 ? "s" : ""}`}
        />
        <div className="space-y-4">
          {poses.map((pose) => {
            const photoA = groupA.photos.find((photo) => normalizePose(photo) === pose);
            const photoB = groupB.photos.find((photo) => normalizePose(photo) === pose);
            return (
              <div key={pose}>
                <p className="mb-1.5 text-xs font-semibold capitalize tracking-wide text-muted">
                  {pose === "other" ? "Other" : pose}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <CompareCell photo={photoA} poseLabel={pose} onView={setViewing} />
                  <CompareCell photo={photoB} poseLabel={pose} onView={setViewing} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {viewing ? (
        <Lightbox src={viewing.src} caption={viewing.caption} onClose={() => setViewing(null)} />
      ) : null}
    </div>
  );
}

function Header() {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Compare</h1>
      <p className="mt-1 text-sm text-muted">
        Line up any two weeks so your trainer can see exactly what changed.
      </p>
    </div>
  );
}

function WeekSelect({
  label,
  value,
  groups,
  onChange,
  tone,
}: {
  label: string;
  value: string;
  groups: WeekGroup[];
  onChange: (value: string) => void;
  tone: "muted" | "accent";
}) {
  return (
    <label className="grid gap-1.5">
      <span
        className={`text-xs font-semibold uppercase tracking-wide ${
          tone === "accent" ? "text-accent" : "text-muted"
        }`}
      >
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full appearance-none rounded-2xl border border-line bg-surface-2/70 px-3.5 py-2.5 text-sm font-medium text-ink outline-none transition focus:border-accent/50"
      >
        {groups.map((group) => (
          <option key={group.week_key} value={group.week_key}>
            {group.label} · {group.photos.length} photo{group.photos.length > 1 ? "s" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

function CompareCell({
  photo,
  poseLabel: label,
  onView,
}: {
  photo?: BodyPhoto;
  poseLabel: string;
  onView: (value: { src: string; caption: string }) => void;
}) {
  if (!photo) {
    return (
      <div className="grid aspect-[3/4] place-items-center rounded-2xl border border-dashed border-line text-[11px] text-muted">
        No {label} shot
      </div>
    );
  }

  const weight = formatWeight(photo.weight);

  return (
    <button
      type="button"
      onClick={() =>
        onView({
          src: imageUrl(photo.image),
          caption: `${prettyDate(photo.date)}${weight ? ` · ${weight}` : ""}`,
        })
      }
      className="overflow-hidden rounded-2xl border border-line bg-surface-2/50 text-left transition active:scale-[0.98]"
    >
      <img src={imageUrl(photo.image)} alt={label} className="aspect-[3/4] w-full object-cover" />
      <span className="flex items-center justify-between gap-1 px-2 py-1.5 text-[10px] text-muted">
        <span>{prettyDate(photo.date)}</span>
        {weight ? <span className="tabular-nums">{weight}</span> : null}
      </span>
    </button>
  );
}

function normalizePose(photo: BodyPhoto): string {
  return photo.pose?.trim().toLowerCase() || "other";
}

function collectPoses(a: WeekGroup, b: WeekGroup): string[] {
  const found = new Set<string>();
  for (const photo of [...a.photos, ...b.photos]) found.add(normalizePose(photo));
  const ordered = POSE_ORDER.filter((pose) => found.has(pose));
  const extras = [...found].filter((pose) => !POSE_ORDER.includes(pose)).sort();
  return [...ordered, ...extras];
}

function latestWeight(group: WeekGroup): number | null {
  for (const photo of group.photos) {
    if (photo.weight !== null) return photo.weight;
  }
  return null;
}

function spanBetween(a: WeekGroup, b: WeekGroup): string {
  const weeks = new Set([a.week_key, b.week_key]);
  return `${weeks.size} week${weeks.size > 1 ? "s" : ""}`;
}
