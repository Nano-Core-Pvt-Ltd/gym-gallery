"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, Spinner } from "./ui";

export default function LoginForm() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!pin || busy) return;

    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });

      if (response.ok) {
        // Clear local state before navigating so the form never renders
        // its "unlocking" state or a stale PIN if this route is restored.
        setPin("");
        setBusy(false);
        router.replace("/");
        router.refresh();
        return;
      }

      setPin("");
      setError("That PIN does not match. Try again.");
      setBusy(false);
    } catch {
      setError("Network error. Please retry.");
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 py-12">
      <div className="animate-rise w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="grid size-16 place-items-center rounded-3xl bg-accent text-2xl font-black text-accent-ink shadow-[0_20px_50px_-18px_rgba(184,241,75,0.8)]">
            G
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight">Gym Gallery</h1>
          <p className="mt-1.5 text-sm text-muted">
            Meals and weekly body progress, in one place.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-line bg-surface/80 p-6 backdrop-blur-sm"
        >
          <label htmlFor="pin" className="text-xs font-semibold uppercase tracking-wide text-muted">
            Enter PIN
          </label>
          <input
            id="pin"
            name="pin"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            autoFocus
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            placeholder="••••"
            className="mt-2 w-full rounded-2xl border border-line bg-surface-2/70 px-4 py-3.5 text-center text-lg tracking-[0.4em] text-ink outline-none transition placeholder:tracking-widest placeholder:text-muted/60 focus:border-accent/50 focus:ring-2 focus:ring-accent/20"
          />

          {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}

          <Button
            type="submit"
            disabled={busy || pin.length === 0}
            className="mt-5 w-full"
          >
            {busy ? <Spinner /> : null}
            {busy ? "Unlocking…" : "Unlock gallery"}
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-muted">
          Sharing this gallery with your trainer? Send them the same PIN.
        </p>
      </div>
    </div>
  );
}
