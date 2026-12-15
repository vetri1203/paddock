import Link from "next/link";
import { cn } from "@/lib/format";

export function TelemetryTabs({
  active,
  year,
  session,
  driver,
  driver2
}: {
  active: "lap" | "race";
  year: number;
  session?: number;
  driver?: number;
  driver2?: number;
}) {
  const query = new URLSearchParams({ year: String(year) });
  if (session) query.set("session", String(session));
  if (driver) query.set("driver", String(driver));
  if (driver2) query.set("driver2", String(driver2));
  return (
    <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Telemetry views">
      <Link
        href={`/telemetry?${query.toString()}`}
        role="tab"
        aria-selected={active === "lap"}
        className={cn("chip", active === "lap" ? "!border-cyan/50 !bg-cyan/10 !text-cyan" : "hover:!border-[#586777] hover:!text-ink")}
      >
        Lap comparison
      </Link>
      <Link
        href={`/telemetry/race?${query.toString()}`}
        role="tab"
        aria-selected={active === "race"}
        className={cn("chip", active === "race" ? "!border-cyan/50 !bg-cyan/10 !text-cyan" : "hover:!border-[#586777] hover:!text-ink")}
      >
        Race replay
      </Link>
    </div>
  );
}
