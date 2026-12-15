import { cn } from "@/lib/format";
import type { MultiSectionOwnership } from "@/analytics/telemetry";

export interface DominanceDriver {
  code: string;
  color: string;
}

export function DominanceStats({
  drivers,
  sections,
  title = "Lap dominance"
}: {
  drivers: DominanceDriver[];
  sections: MultiSectionOwnership[];
  title?: string;
}) {
  if (drivers.length < 2) {
    return (
      <div className="rounded-lg border border-dashed border-[#354453] p-4 text-center text-[11px] text-muted">
        Select at least two drivers to calculate dominance.
      </div>
    );
  }

  const counts = drivers.map((_, index) => sections.filter((section) => section.owner === index).length);
  const neutral = sections.filter((section) => section.owner === null).length;
  const total = Math.max(1, sections.length);
  const maxGap = Math.max(0.05, ...sections.map((section) => section.gapSeconds ?? 0));
  const closest = sections
    .filter((section) => section.gapSeconds !== null)
    .sort((a, b) => (a.gapSeconds ?? 0) - (b.gapSeconds ?? 0))[0];

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-dim">{title}</span>
        <span className="text-[10px] text-muted">
          {total} sections · closest {closest?.gapSeconds == null ? "—" : `${closest.gapSeconds.toFixed(3)} s`}
        </span>
      </div>

      <div className="flex h-3 overflow-hidden rounded-full bg-raised" aria-hidden="true">
        {drivers.map((driver, index) => (
          <div
            key={driver.code}
            style={{ width: `${(counts[index] / total) * 100}%`, background: driver.color }}
            title={`${driver.code}: ${counts[index]} sections`}
          />
        ))}
        <div style={{ width: `${(neutral / total) * 100}%`, background: "#3a4a59" }} title={`Even: ${neutral} sections`} />
      </div>

      <div className="flex flex-wrap gap-3 text-[10px]">
        {drivers.map((driver, index) => (
          <span key={driver.code} className="inline-flex items-center gap-1.5 text-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: driver.color }} />
            {driver.code} <span className="num text-ink">{counts[index]}</span>
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-dim">
          <span className="h-2 w-2 rounded-full bg-[#3a4a59]" /> even <span className="num text-ink">{neutral}</span>
        </span>
      </div>

      <div className="flex h-8 items-end gap-1" aria-hidden="true">
        {sections.map((section) => {
          const driver = section.owner === null ? null : drivers[section.owner];
          const height = Math.max(8, ((section.gapSeconds ?? 0) / maxGap) * 100);
          return (
            <span
              key={section.index}
              title={`Section ${section.index + 1}: ${driver ? `${driver.code} faster by ${(section.gapSeconds ?? 0).toFixed(3)} s` : "even"}`}
              className={cn("flex-1 rounded-sm", driver ? "" : "bg-[#3a4a59]")}
              style={{ height: `${height}%`, background: driver?.color }}
            />
          );
        })}
      </div>
      <p className="text-[9px] leading-relaxed text-dim">
        Bars show the time gap to the next-fastest driver in each equal-distance section. These are derived from speed-integrated distance, not official corner timing.
      </p>
    </div>
  );
}
