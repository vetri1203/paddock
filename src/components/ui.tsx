import type { ReactNode } from "react";
import { cn } from "@/lib/format";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  tag,
  actions,
  children,
  className,
  bodyClassName,
  id
}: {
  title?: string;
  tag?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section className={cn("panel", className)} id={id}>
      {title || tag || actions ? (
        <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {title ? <h2 className="truncate font-heading text-[13px] font-semibold tracking-wide text-ink">{title}</h2> : null}
            {tag ? <span className="chip shrink-0 !py-1 !text-[9px]">{tag}</span> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cn("panel-pad", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  note,
  accent,
  icon
}: {
  label: string;
  value: ReactNode;
  note?: string;
  accent?: "red" | "green" | "amber" | "cyan";
  icon?: ReactNode;
}) {
  const accentClass =
    accent === "red"
      ? "text-redtext"
      : accent === "green"
        ? "text-green"
        : accent === "amber"
          ? "text-amber"
          : accent === "cyan"
            ? "text-cyan"
            : "text-ink";
  return (
    <div className="panel panel-pad">
      <div className="flex items-start justify-between gap-2">
        <div className="label">{label}</div>
        {icon ? <span className={cn("opacity-70", accentClass)}>{icon}</span> : null}
      </div>
      <div className={cn("metric-value", accentClass)}>{value}</div>
      {note ? <div className="mt-2 text-[11px] leading-snug text-dim">{note}</div> : null}
    </div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "red" | "cyan" }) {
  const styles =
    tone === "green"
      ? "border-green/30 bg-green/10 text-green"
      : tone === "amber"
        ? "border-amber/30 bg-amber/10 text-amber"
        : tone === "red"
          ? "border-red/40 bg-red/10 text-redtext"
          : tone === "cyan"
            ? "border-cyan/30 bg-cyan/10 text-cyan"
            : "border-border bg-raised text-muted";
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em]", styles)}>{children}</span>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-[#354453] p-6 text-center">
      <div className="text-sm font-semibold text-ink">{title}</div>
      <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorPanel({ title, body }: { title: string; body: string }) {
  return (
    <div className="error-panel" role="alert">
      <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em]">Red flag · data link interrupted</div>
      <div className="font-semibold">{title}</div>
      <p className="mt-1 text-xs leading-relaxed text-[#e5b7b4]">{body}</p>
    </div>
  );
}

export function PickerBar({ children, label = "Filters" }: { children: ReactNode; label?: string }) {
  return (
    <form method="get" className="panel panel-pad flex flex-wrap items-end gap-3" aria-label={label}>
      {children}
      <button type="submit" className="btn btn-primary">
        Apply
      </button>
    </form>
  );
}

export function FieldLabel({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("grid gap-1.5", className)}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function DataSource({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-dim">{children}</div>;
}
