"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { formatWeight, isWeekend, prettyDate, todayStr, weekLabel, weekStartOf, weekKey } from "@/lib/date";
import { groupByWeek, imageUrl, type BodyPhoto, type WeekGroup } from "@/lib/types";
import { IconCamera, IconCheck, IconTrash } from "./icons";
import Lightbox from "./Lightbox";
import { Button, Card, Chip, EmptyState, Spinner } from "./ui";

const POSES: { value: string; label: string }[] = [
  { value: "front", label: "Front" },
  { value: "side", label: "Side" },
  { value: "back", label: "Back" },
];

export default function BodyView() {
  const [photos, setPhotos] = useState<BodyPhoto[] | null>(null);
  const [viewing, setViewing] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/body")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((payload: { photos: BodyPhoto[] }) => {
        if (!cancelled) setPhotos(payload.photos);
      })
      .catch(() => {
        if (!cancelled) setPhotos([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(() => {
    fetch("/api/body")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((payload: { photos: BodyPhoto[] }) => setPhotos(payload.photos))
      .catch(() => setPhotos([]));
  }, []);

  const groups = photos ? groupByWeek(photos, weekLabel) : [];
  const currentWeek = weekKey(todayStr());
  const total = photos?.length ?? 0;

  return (
    <div className="animate-rise space-y-4 pt-2">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Body progress</h1>
        <p className="mt-1 text-sm text-muted">
          Upload front, side and back shots each weekend to compare week by week.
        </p>
      </div>

      <UploadCard onSaved={refresh} />

      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-ink">
            {groups.length > 0
              ? `${groups.length} week${groups.length > 1 ? "s" : ""} logged`
              : "Your progress gallery"}
          </p>
          {total > 0 ? (
            <span className="text-xs text-muted">{total} photo{total > 1 ? "s" : ""}</span>
          ) : null}
        </div>

        {photos === null ? (
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="aspect-3/4 animate-pulse rounded-2xl border border-line bg-surface-2/50"
              />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <EmptyState
            title="No photos yet"
            hint="Your first weekend check-in starts the comparison."
            icon={<IconCamera className="size-6" />}
          />
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <WeekBlock
                key={group.week_key}
                group={group}
                isCurrent={group.week_key === currentWeek}
                onView={setViewing}
                onChanged={refresh}
              />
            ))}
          </div>
        )}
      </Card>

      {viewing ? (
        <Lightbox src={viewing.src} caption={viewing.caption} onClose={() => setViewing(null)} />
      ) : null}
    </div>
  );
}

function WeekBlock({
  group,
  isCurrent,
  onView,
  onChanged,
}: {
  group: WeekGroup;
  isCurrent: boolean;
  onView: (value: { src: string; caption: string }) => void;
  onChanged: () => void;
}) {
  const ordered = [...group.photos].sort(
    (a, b) => poseRank(a.pose) - poseRank(b.pose) || b.id - a.id,
  );

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">{group.label}</p>
        {isCurrent ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/12 px-2.5 py-1 text-[11px] font-semibold text-accent">
            <IconCheck className="size-3.5" />
            This week
          </span>
        ) : (
          <span className="text-[11px] text-muted">{group.week_key}</span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {ordered.map((photo) => (
          <PhotoTile key={photo.id} photo={photo} onView={onView} onChanged={onChanged} />
        ))}
      </div>
    </div>
  );
}

function PhotoTile({
  photo,
  onView,
  onChanged,
}: {
  photo: BodyPhoto;
  onView: (value: { src: string; caption: string }) => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(photo.note ?? "");
  const [saving, setSaving] = useState(false);
  const weight = formatWeight(photo.weight);

  async function remove() {
    if (!window.confirm("Remove this photo?")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/body/${photo.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("failed");
      onChanged();
    } catch {
      setBusy(false);
    }
  }

  async function saveNote() {
    setSaving(true);
    try {
      const response = await fetch(`/api/body/${photo.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ note: note.trim() || null }),
      });
      if (!response.ok) throw new Error("failed");
      setEditing(false);
      onChanged();
    } catch {
      setSaving(false);
    }
  }

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-line bg-surface-2/50">
      <button
        type="button"
        onClick={() =>
          onView({
            src: imageUrl(photo.image),
            caption: `${prettyDate(photo.date)}${weight ? ` · ${weight}` : ""}`,
          })
        }
        className="block aspect-3/4 w-full"
      >
        <img src={imageUrl(photo.image)} alt={photo.pose ?? "Progress"} className="size-full object-cover" />
      </button>

      <button
        type="button"
        aria-label="Remove photo"
        onClick={remove}
        disabled={busy}
        className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/60 text-white/80 backdrop-blur transition hover:text-white active:scale-95"
      >
        {busy ? <Spinner className="size-3.5" /> : <IconTrash className="size-3.5" />}
      </button>

      <div className="flex items-center justify-between gap-1 px-1.5 py-1 text-[10px] text-muted">
        <span className="capitalize">{photo.pose ?? "shot"}</span>
        {weight ? <span className="tabular-nums">{weight}</span> : null}
      </div>

      <div className="px-1.5 pb-1.5">
        {editing ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={note}
              autoFocus
              onChange={(event) => setNote(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") saveNote();
                if (event.key === "Escape") setEditing(false);
              }}
              placeholder="Add a note"
              className="min-w-0 flex-1 rounded-lg border border-line bg-surface-2/60 px-2 py-1 text-[11px] text-ink outline-none transition placeholder:text-muted/70 focus:border-accent/50"
            />
            <button
              type="button"
              aria-label="Save note"
              onClick={saveNote}
              disabled={saving}
              className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition active:scale-95 disabled:opacity-50"
            >
              {saving ? <Spinner className="size-3" /> : <IconCheck className="size-3.5" />}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setNote(photo.note ?? "");
              setEditing(true);
            }}
            className={`block w-full rounded-lg px-2 py-1 text-left text-[11px] transition hover:bg-surface-2/60 ${photo.note ? "text-ink" : "text-muted hover:text-ink"
              }`}
          >
            {photo.note ? photo.note : "+ Add note"}
          </button>
        )}
      </div>
    </div>
  );
}

function UploadCard({ onSaved }: { onSaved: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState(todayStr());
  const [pose, setPose] = useState("front");
  const [weight, setWeight] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setError(null);
    event.target.value = "";
  }

  function reset() {
    setFile(null);
    setPreview(null);
    setWeight("");
    setNote("");
    setError(null);
  }

  async function save() {
    if (!file) {
      setError("Add a photo first.");
      return;
    }
    setBusy(true);
    setError(null);

    const form = new FormData();
    form.set("date", date);
    form.set("pose", pose);
    form.set("image", file);
    if (weight.trim()) form.set("weight", weight.trim());
    if (note.trim()) form.set("note", note.trim());

    try {
      const response = await fetch("/api/body", { method: "POST", body: form });
      if (!response.ok) throw new Error("failed");
      reset();
      onSaved();
    } catch {
      setError("Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const weekend = isWeekend(date);

  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">New check-in</p>
          <p className="text-xs text-muted">
            {weekend ? "Weekend — perfect time to shoot." : "Tip: upload on a weekend."}
          </p>
        </div>
        <Chip active={weekStartOf(date) === weekStartOf(todayStr())}>
          {weekStartOf(date) === weekStartOf(todayStr()) ? "This week" : "Past week"}
        </Chip>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={pick}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="relative block w-full overflow-hidden rounded-2xl border border-line bg-surface-2/40"
      >
        {preview ? (
          <img src={preview} alt="Preview" className="aspect-3/4 w-full object-cover" />
        ) : (
          <span className="flex aspect-3/4 w-full flex-col items-center justify-center gap-2 text-muted transition hover:text-ink">
            <span className="grid size-12 place-items-center rounded-2xl border border-dashed border-line">
              <IconCamera />
            </span>
            <span className="text-xs font-medium">Add progress photo</span>
          </span>
        )}
      </button>

      <div className="grid gap-3">
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Date</span>
          <input
            type="date"
            value={date}
            max={todayStr()}
            onChange={(event) => {
              if (event.target.value) setDate(event.target.value);
            }}
            className="w-full rounded-2xl border border-line bg-surface-2/60 px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-accent/50"
          />
        </label>

        <div className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Pose</span>
          <div className="flex gap-2">
            {POSES.map((option) => (
              <Chip
                key={option.value}
                active={pose === option.value}
                onClick={() => setPose(option.value)}
                className="flex-1"
              >
                {option.label}
              </Chip>
            ))}
          </div>
        </div>

        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
            Weight (kg, optional)
          </span>
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min="0"
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            placeholder="e.g. 78.5"
            className="w-full rounded-2xl border border-line bg-surface-2/60 px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-accent/50"
          />
        </label>

        <input
          type="text"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Note (optional)"
          className="w-full rounded-2xl border border-line bg-surface-2/60 px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-accent/50"
        />
      </div>

      {error ? <p className="text-xs text-red-300">{error}</p> : null}

      <div className="flex gap-2">
        <Button type="button" onClick={save} disabled={busy} className="flex-1">
          {busy ? <Spinner /> : <IconCheck className="size-4" />}
          Save check-in
        </Button>
        {preview ? (
          <Button type="button" variant="ghost" onClick={reset} disabled={busy}>
            Clear
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

function poseRank(pose: string | null): number {
  const index = POSES.findIndex((option) => option.value === pose);
  return index === -1 ? POSES.length : index;
}
