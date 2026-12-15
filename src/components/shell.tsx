"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { NavigationLoader } from "@/components/navigation-loader";
import { cn } from "@/lib/format";
import {
  ActivityIcon,
  CalendarIcon,
  CircuitIcon,
  DashboardIcon,
  FileIcon,
  FlagIcon,
  GaugeIcon,
  MenuIcon,
  TargetIcon,
  UsersIcon
} from "@/components/icons";

const NAV = [
  { href: "/", label: "Overview", Icon: DashboardIcon },
  { href: "/drivers", label: "Drivers", Icon: UsersIcon },
  { href: "/constructors", label: "Constructors", Icon: FlagIcon },
  { href: "/sessions", label: "Race Sessions", Icon: CalendarIcon },
  { href: "/telemetry", label: "Telemetry", Icon: ActivityIcon },
  { href: "/strategy", label: "Strategy", Icon: TargetIcon },
  { href: "/simulator", label: "Simulator", Icon: GaugeIcon },
  { href: "/circuits", label: "Circuits", Icon: CircuitIcon },
  { href: "/reports", label: "Reports", Icon: FileIcon }
];

const TITLES: Record<string, string> = {
  ...Object.fromEntries(NAV.map((item) => [item.href, item.label])),
  "/telemetry/race": "Race Replay"
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const title = TITLES[pathname] ?? "Workspace";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <Suspense fallback={null}>
        <NavigationLoader />
      </Suspense>
      <a
        href="#main"
        className="fixed left-3 top-3 z-50 -translate-y-20 rounded-lg bg-red px-4 py-2 text-xs font-bold text-white focus:translate-y-0"
      >
        Skip to main content
      </a>

      {open ? (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[236px] flex-col gap-6 border-r border-border bg-sidebar px-3.5 py-5 transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-auto lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="PADDOCK navigation"
      >
        <div className="flex items-center gap-2.5 px-2">
          <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" role="img" aria-label="PADDOCK mark">
            <rect x="12" y="10" width="10" height="44" fill="#E10600" />
            <path d="M22 14h13c10 0 17 6 17 16s-7 16-17 16H22" fill="none" stroke="#F2F5F8" strokeWidth="10" />
            <rect x="12" y="58" width="40" height="2" fill="#E10600" opacity=".6" />
          </svg>
          <div className="min-w-0">
            <div className="font-heading text-lg font-bold leading-none tracking-[0.14em] text-ink">PADDOCK</div>
            <div className="mt-1 text-[8px] font-extrabold uppercase tracking-[0.16em] text-redtext">
              Motorsport Intelligence
            </div>
            <div className="mt-1 whitespace-nowrap text-[7px] uppercase tracking-[0.09em] text-dim">
              Beyond the race. Into the data.
            </div>
          </div>
        </div>

        <nav className="grid gap-1" aria-label="Primary">
          <div className="px-2.5 pb-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-dim">Workspace</div>
          {NAV.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-[#202a35] text-white shadow-[inset_3px_0_0_var(--red)]"
                    : "text-muted hover:bg-[#1a232e] hover:text-white"
                )}
              >
                <item.Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-lg border border-border p-3 text-[10px] text-muted">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="uppercase tracking-[0.1em]">Data link</span>
            <span className="flex items-center gap-1.5 font-bold text-green">
              <span className="h-1.5 w-1.5 rounded-full bg-green" /> Historical
            </span>
          </div>
          <p className="leading-relaxed">
            Jolpica results · OpenF1 session data. Completed sessions only; no live timing.
          </p>
          <p className="mt-2 text-[9px] leading-relaxed text-dim">
            Independent concept. Not affiliated with Formula 1, the FIA, teams or drivers.
          </p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-bg/85 px-4 backdrop-blur-md sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="btn !min-h-9 !px-2.5 lg:hidden"
              aria-label="Open navigation"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <div className="truncate text-xs text-muted">
              PADDOCK <span className="px-1 text-[#536170]">/</span> <strong className="font-semibold text-ink">{title}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border border-[#245943] bg-[#10251e] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-green sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-green" /> History mode
            </span>
            <span className="hidden font-mono text-[10px] text-dim md:inline">Jolpica · OpenF1</span>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
