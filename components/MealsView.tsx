"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { addDays, prettyDate, todayStr } from "@/lib/date";
import { imageUrl, type Meal, type MealType } from "@/lib/types";
import { IconCamera, IconCheck, IconChevronLeft, IconChevronRight, IconTrash } from "./icons";
import Lightbox from "./Lightbox";
import { Button, Card, Chip, Spinner } from "./ui";

const SLOTS: { type: MealType; label: string; hint: string }[] = [
  { type: "breakfast", label: "Breakfast", hint: "Start the day right" },
  { type: "lunch", label: "Lunch", hint: "Midday fuel" },
  { type: "dinner", label: "Dinner", hint: "Evening plate" },
];

export default function MealsView() {
  const [date, setDate] = useState(todayStr());
  const [data, setData] = useState<{ date: string; meals: Meal[] } | null>(null);
  const [viewing, setViewing] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/meals?date=${date}`)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((payload: { date: string; meals: Meal[] }) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) setData({ date, meals: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [date]);

  const refresh = useCallback(() => {
    fetch(`/api/meals?date=${date}`)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((payload: { date: string; meals: Meal[] }) => setData(payload))
      .catch(() => setData({ date, meals: [] }));
  }, [date]);

  const meals = !data || data.date !== date ? null : data.meals;

  return (
    <div className="animate-rise space-y-4 pt-2">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Meals</h1>
        <p className="mt-1 text-sm text-muted">
          Snap breakfast, lunch and dinner to build a visual food log.
        </p>
      </div>

      <Card className="flex items-center gap-2 p-3">
        <button
          type="button"
          aria-label="Previous day"
          onClick={() => setDate((current) => addDays(current, -1))}
          className="grid size-10 shrink-0 place-items-center rounded-2xl border border-line text-muted transition hover:text-ink active:scale-95"
        >
          <IconChevronLeft />
        </button>
        <div className="flex min-w-0 flex-1 flex-col items-center">
          <input
            type="date"
            value={date}
            max={todayStr()}
            onChange={(event) => {
              if (event.target.value) setDate(event.target.value);
            }}
            className="w-full bg-transparent text-center text-sm font-semibold text-ink outline-none"
          />
          <span className="text-[11px] text-muted">{prettyDate(date)}</span>
        </div>
        <button
          type="button"
          aria-label="Next day"
          disabled={date >= todayStr()}
          onClick={() => setDate((current) => addDays(current, 1))}
          className="grid size-10 shrink-0 place-items-center rounded-2xl border border-line text-muted transition hover:text-ink active:scale-95 disabled:opacity-40"
        >
          <IconChevronRight />
        </button>
      </Card>

      {date !== todayStr() ? (
        <div className="flex justify-center">
          <Chip onClick={() => setDate(todayStr())} active>
            Jump to today
          </Chip>
        </div>
      ) : null}

      {meals === null ? (
        <div className="space-y-3">
          {SLOTS.map((slot) => (
            <div
              key={slot.type}
              className="h-40 animate-pulse rounded-3xl border border-line bg-surface/60"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {SLOTS.map((slot) => (
            <MealSlot
              key={`${date}-${slot.type}`}
              date={date}
              type={slot.type}
              label={slot.label}
              hint={slot.hint}
              meal={meals.find((entry) => entry.type === slot.type)}
              onSaved={refresh}
              onView={setViewing}
            />
          ))}
        </div>
      )}

      {viewing ? (
        <Lightbox
          src={viewing.src}
          caption={viewing.caption}
          onClose={() => setViewing(null)}
        />
      ) : null}
    </div>
  );
}

function MealSlot({
  date,
  type,
  label,
  hint,
  meal,
  onSaved,
  onView,
}: {
  date: string;
  type: MealType;
  label: string;
  hint: string;
  meal?: Meal;
  onSaved: () => void;
  onView: (value: { src: string; caption: string }) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [note, setNote] = useState(meal?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [noteBusy, setNoteBusy] = useState(false);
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
    setNote(meal?.note ?? "");
    setError(null);
    event.target.value = "";
  }

  function cancel() {
    setFile(null);
    setPreview(null);
    setNote(meal?.note ?? "");
    setError(null);
  }

  async function saveNote() {
    if (!meal) return;
    setNoteBusy(true);
    setError(null);

    try {
      const response = await fetch(`/api/meals/${meal.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ note: note.trim() || null }),
      });
      if (!response.ok) throw new Error("failed");
      setNote(note.trim());
      onSaved();
    } catch {
      setError("Could not save. Please try again.");
    } finally {
      setNoteBusy(false);
    }
  }

  async function save() {
    if (!file) return;
    setBusy(true);
    setError(null);

    const form = new FormData();
    form.set("date", date);
    form.set("type", type);
    form.set("image", file);
    if (note.trim()) form.set("note", note.trim());

    try {
      const response = await fetch("/api/meals", { method: "POST", body: form });
      if (!response.ok) throw new Error("failed");
      cancel();
      onSaved();
    } catch {
      setError("Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!meal) return;
    if (!window.confirm(`Remove the ${label.toLowerCase()} photo?`)) return;

    setBusy(true);
    try {
      const response = await fetch(`/api/meals/${meal.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("failed");
      onSaved();
    } catch {
      setError("Could not remove. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const src = preview ?? (meal ? imageUrl(meal.image) : null);
  const editing = Boolean(preview);
  const noteChanged = (meal?.note ?? "") !== note;

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-ink">{label}</p>
          <p className="text-xs text-muted">{hint}</p>
        </div>
        {meal && !editing ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/12 px-2.5 py-1 text-[11px] font-semibold text-accent">
            <IconCheck className="size-3.5" />
            Logged
          </span>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={pick}
      />

      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface-2/40">
        {src ? (
          <button
            type="button"
            onClick={() => !editing && onView({ src, caption: `${label} · ${prettyDate(date)}` })}
            className="block aspect-4/3 w-full"
          >
            <img src={src} alt={label} className="size-full object-cover" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-4/3 w-full flex-col items-center justify-center gap-2 text-muted transition hover:text-ink"
          >
            <span className="grid size-12 place-items-center rounded-2xl border border-dashed border-line">
              <IconCamera />
            </span>
            <span className="text-xs font-medium">Add {label.toLowerCase()} photo</span>
          </button>
        )}

        {busy ? (
          <div className="absolute inset-0 grid place-items-center bg-black/60 text-accent">
            <Spinner className="size-6" />
          </div>
        ) : null}
      </div>

      {editing || meal ? (
        <div className="mt-3 space-y-3">
          <input
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Add a note (optional)"
            className="w-full rounded-2xl border border-line bg-surface-2/60 px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-accent/50"
          />

          {error ? <p className="text-xs text-red-300">{error}</p> : null}

          <div className="flex flex-wrap gap-2">
            {editing ? (
              <>
                <Button type="button" onClick={save} disabled={busy} className="px-4 py-2.5">
                  {busy ? <Spinner /> : null}
                  Save photo
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={cancel}
                  disabled={busy}
                  className="px-4 py-2.5"
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="soft"
                  onClick={saveNote}
                  disabled={noteBusy || !noteChanged}
                  className="px-4 py-2.5"
                >
                  {noteBusy ? <Spinner /> : null}
                  Save note
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => inputRef.current?.click()}
                  disabled={busy}
                  className="px-4 py-2.5"
                >
                  Replace
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  onClick={remove}
                  disabled={busy}
                  className="px-4 py-2.5"
                >
                  <IconTrash className="size-4" />
                  Remove
                </Button>
              </>
            )}
          </div>
        </div>
      ) : error ? (
        <p className="mt-3 text-xs text-red-300">{error}</p>
      ) : null}
    </Card>
  );
}
