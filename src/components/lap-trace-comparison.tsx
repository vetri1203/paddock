"use client";

import { useEffect, useMemo, useState } from "react";
import { CompareTelemetryChart, type CompareTrace } from "@/components/charts/compare-telemetry-chart";
import type { TelemetrySample } from "@/domain/types";
import { cn } from "@/lib/format";
import { multiSectionOwnership } from "@/analytics/telemetry";
import { DominanceStats } from "@/components/dominance-stats";

function latestAt(samples: TelemetrySample[], time: number): TelemetrySample | null {
  if (samples.length === 0) return null;
  let low = 0;
  let high = samples.length - 1;
  let found: TelemetrySample | null = null;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (samples[mid].seconds <= time) {
      found = samples[mid];
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return found;
}

function drsLabel(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  if (value >= 10) return "On";
  if (value >= 8) return "Eligible";
  return "Off";
}

export function LapTraceComparison({ a, b }: { a: CompareTrace; b: CompareTrace | null }) {
  const maxTime = useMemo(() => {
    const times = [a, b]
      .filter((trace): trace is CompareTrace => trace !== null)
      .flatMap((trace) => trace.samples.map((sample) => sample.seconds));
    return times.length ? Math.max(...times) : 1;
  }, [a, b]);

  const [time, setTime] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTime(maxTime);
      return;
    }

    setTime(0);
    let frame = 0;
    const started = performance.now();
    const duration = 1250;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setTime(maxTime * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [maxTime, a, b]);

  const sections = useMemo(() => multiSectionOwnership(b ? [a.samples, b.samples] : [a.samples]), [a.samples, b]);

  const sampleA = latestAt(a.samples, time);
  const sampleB = b ? latestAt(b.samples, time) : null;
  const displayTime = Math.round(time * 10) / 10;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[9px] uppercase tracking-[0.14em] text-dim">Automatic draw-in transition</span>
        <span className="chip !text-[9px]">{time.toFixed(1)} s / {maxTime.toFixed(1)} s</span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {[
          { trace: a, sample: sampleA, color: "text-cyan" },
          { trace: b, sample: sampleB, color: "text-amber" }
        ].map((item) =>
          item.trace ? (
            <div key={item.trace.code} className="rounded-lg border border-border bg-[#101a23] px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-dim">
                  <span className="h-2 w-2 rounded-full" style={{ background: item.trace.color }} />
                  {item.trace.code}
                </span>
                <span className={cn("num text-[10px]", item.color)}>current sample</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                <div className="flex justify-between gap-2"><span className="text-dim">Speed</span><span className="num text-ink">{item.sample?.speedKph == null ? "—" : `${Math.round(item.sample.speedKph)} km/h`}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">Gear</span><span className="num text-ink">{item.sample?.gear ?? "—"}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">Throttle</span><span className="num text-ink">{item.sample?.throttlePct == null ? "—" : `${Math.round(item.sample.throttlePct)}%`}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">Brake</span><span className={cn("num", (item.sample?.brake ?? 0) >= 50 ? "text-redtext" : "text-ink")}>{(item.sample?.brake ?? 0) >= 50 ? "On" : "Off"}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">DRS</span><span className="num text-ink">{drsLabel(item.sample?.drs)}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">RPM</span><span className="num text-ink">{item.sample?.rpm ?? "—"}</span></div>
              </div>
            </div>
          ) : null
        )}
      </div>

      <CompareTelemetryChart a={a} b={b} time={displayTime} maxTime={maxTime} />

      <div className="rounded-lg border border-border bg-[#101a23] p-3">
        <DominanceStats
          drivers={[{ code: a.code, color: a.color }, ...(b ? [{ code: b.code, color: b.color }] : [])]}
          sections={sections}
        />
      </div>

      <div className="flex flex-wrap gap-4 border-t border-border pt-3 text-[10px] text-dim">
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-cyan" /> {a.code}</span>
        {b ? <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-amber" /> {b.code}</span> : null}
        <span>Brake is the provider 0/100 signal. Gear 0 means neutral. DRS may be null for a session.</span>
      </div>
    </div>
  );
}
