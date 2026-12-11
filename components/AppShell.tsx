"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { IconBody, IconCompare, IconHome, IconLogout, IconMeal } from "./icons";

const NAV = [
  { href: "/", label: "Today", Icon: IconHome },
  { href: "/meals", label: "Meals", Icon: IconMeal },
  { href: "/body", label: "Body", Icon: IconBody },
  { href: "/compare", label: "Compare", Icon: IconCompare },
] as const;

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 pt-3">
      <header className="flex items-center justify-between py-2">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-2xl bg-accent text-base font-black text-accent-ink">
            G
          </span>
          <span className="text-lg font-semibold tracking-tight">Gym Gallery</span>
        </Link>
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          aria-label="Log out"
          className="grid size-10 place-items-center rounded-full border border-line text-muted transition hover:text-ink active:scale-95 disabled:opacity-50"
        >
          <IconLogout />
        </button>
      </header>

      <main className="flex-1 pb-32">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-2xl px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-1 rounded-3xl border border-line bg-surface/95 p-1.5 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.95)] backdrop-blur-xl">
          {NAV.map(({ href, label, Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-medium transition ${
                  active ? "bg-accent/15 text-accent" : "text-muted hover:text-ink"
                }`}
              >
                <Icon className="size-5" />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
