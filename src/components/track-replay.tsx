"use client";

import { useEffect, useMemo, useState } from "react";
import type { LocationPoint, TelemetrySample } from "@/domain/types";
import type { DetectedCorner } from "@/analytics/telemetry";
import { StartFinishLine } from "@/components/start-finish-line";
import { formatLapTime, cn } from "@/lib/format";

export interface ReplayDriver {
  code: string;
  name: string;
  color: string;
  lapNumber: number;
  lapSeconds: number;
  tyreAge: number | null;
  compound: string | null;
  location: LocationPoint[];
  samples: TelemetrySample[];
}

function latestAt<T extends { seconds: number }>(points: T[], time: number): T | null {
  if (points.length === 0) return null;
  let low = 0;
  let high = points.length - 1;
  let found: T | null = null;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (points[mid].seconds <= time) {
      found = points[mid];
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  if (!found && points.length > 0 && points[0].seconds <= time + 1) return points[0];
  return found;
}

function drsLabel(value: number | null): string {
  if (value === null) return "—";
  if (value >= 10) return "On";
  if (value >= 8) return "Eligible";
  return "Off";
}

export function TrackReplay({ a, b, corners }: { a: ReplayDriver; b: ReplayDriver | null; corners?: DetectedCorner[] }) {
  const duration = Math.max(a.lapSeconds, b?.lapSeconds ?? 0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = ((now - last) / 1000) * speed;
      last = now;
      setTime((current) => Math.min(duration, current + delta));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, duration]);

  useEffect(() => {
    if (playing && time >= duration) setPlaying(false);
  }, [playing, time, duration]);

  const projection = useMemo(() => {
    const points = [...a.location, ...(b?.location ?? [])];
    if (points.length === 0) return null;
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const width = 680;
    const height = 430;
    const padding = 34;
    const dx = maxX - minX || 1;
    const dy = maxY - minY || 1;
    const scale = Math.min((width - padding * 2) / dx, (height - padding * 2) / dy);
    const offsetX = (width - dx * scale) / 2;
    const offsetY = (height - dy * scale) / 2;
    return {
      width,
      height,
      project: (x: number, y: number) => ({
        x: offsetX + (x - minX) * scale,
        y: height - offsetY - (y - minY) * scale
      })
    };
  }, [a.location, b?.location]);

  const paths = useMemo(() => {
    if (!projection) return { a: "", b: "" };
    const build = (points: LocationPoint[]) =>
      points
        .map((point, index) => {
          const projected = projection.project(point.x, point.y);
          return `${index === 0 ? "M" : "L"}${projected.x.toFixed(1)},${projected.y.toFixed(1)}`;
        })
        .join(" ");
    return { a: build(a.location), b: b ? build(b.location) : "" };
  }, [projection, a.location, b]);

  const currentA = latestAt(a.location, time);
  const currentB = b ? latestAt(b.location, time) : null;
  const sampleA = latestAt(a.samples, time);
  const sampleB = b ? latestAt(b.samples, time) : null;
  const pointA = currentA && projection ? projection.project(currentA.x, currentA.y) : null;
  const pointB = currentB && projection ? projection.project(currentB.x, currentB.y) : null;
  function reset() {
    setPlaying(false);
    setTime(0);
  }

  function renderDriverCard(driver: ReplayDriver, sample: TelemetrySample | null, progress: number, colorClass: string, corner: number | null) {
    return (
      <div className="rounded-lg border border-border bg-[#101a23] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: driver.color }} />
            <span className="font-heading text-sm font-semibold text-ink">{driver.code}</span>
            <span className="text-[9px] uppercase tracking-wide text-dim">Lap {driver.lapNumber}</span>
          </div>
          <span className={cn("font-mono text-[10px]", colorClass)}>{formatLapTime(driver.lapSeconds)}</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
          <div className="flex justify-between gap-2"><span className="text-dim">Speed</span><span className="num text-ink">{sample?.speedKph === null || sample?.speedKph === undefined ? "—" : `${Math.round(sample.speedKph)} km/h`}</span></div>
          <div className="flex justify-between gap-2"><span className="text-dim">Gear</span><span className="num text-ink">{sample?.gear ?? "—"}</span></div>
          <div className="flex justify-between gap-2"><span className="text-dim">Throttle</span><span className="num text-ink">{sample?.throttlePct === null || sample?.throttlePct === undefined ? "—" : `${Math.round(sample.throttlePct)}%`}</span></div>
          <div className="flex justify-between gap-2"><span className="text-dim">Brake</span><span className={cn("num", (sample?.brake ?? 0) >= 50 ? "text-redtext" : "text-ink")}>{(sample?.brake ?? 0) >= 50 ? "On" : "Off"}</span></div>
          <div className="flex justify-between gap-2"><span className="text-dim">DRS</span><span className="num text-ink">{drsLabel(sample?.drs ?? null)}</span></div>
          <div className="flex justify-between gap-2"><span className="text-dim">Tyre age</span><span className="num text-ink">{driver.tyreAge === null ? "—" : `${driver.tyreAge} laps`}</span></div>
          <div className="flex justify-between gap-2"><span className="text-dim">Compound</span><span className="num text-ink">{driver.compound ?? "—"}</span></div>
          <div className="flex justify-between gap-2"><span className="text-dim">Lap progress</span><span className="num text-ink">{Math.min(100, Math.round(progress * 100))}%</span></div>
          <div className="flex justify-between gap-2"><span className="text-dim">Corner</span><span className="num text-ink">{corner === null ? "—" : `T${corner}`}</span></div>
          <div className="flex justify-between gap-2"><span className="text-dim">ERS / boost</span><span className="num text-dim">Unavailable</span></div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-heading text-[13px] font-semibold text-ink">Synchronized lap replay</span>
          <span className="chip !text-[9px]">Derived from OpenF1 location</span>
          <span className="chip !text-[9px]">Both laps start at t=0</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn !min-h-8 !px-3 !text-[10px]"
            onClick={() => {
              if (!playing && time >= duration) setTime(0);
              setPlaying((value) => !value);
            }}
            aria-label={playing ? "Pause replay" : "Play replay"}
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" className="btn !min-h-8 !px-3 !text-[10px]" onClick={reset}>Reset</button>
          <label className="flex items-center gap-1.5 text-[10px] text-dim">
            Speed
            <select className="field !min-h-8 !py-1 !text-[10px]" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} aria-label="Replay speed">
              <option value={1}>1×</option>
              <option value={1.5}>1.5×</option>
              <option value={2}>2×</option>
              <option value={5}>5×</option>
            </select>
          </label>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-[#0d141b]">
        {projection ? (
          <svg viewBox={`0 0 ${projection.width} ${projection.height}`} className="h-auto w-full" role="img" aria-label={`Track replay comparing ${a.code} and ${b?.code ?? "no second driver"}.`}>
            <defs>
              <filter id="glow-a" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <path d={paths.a} fill="none" stroke="#3a4a59" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
            <path d={paths.a} fill="none" stroke={a.color} strokeWidth="2" opacity="0.5" strokeLinecap="round" strokeLinejoin="round" />
            {b ? <path d={paths.b} fill="none" stroke={b.color} strokeWidth="1.5" opacity="0.4" strokeLinecap="round" strokeLinejoin="round" /> : null}
            {projection && a.location.length >= 2 ? <StartFinishLine location={a.location} project={projection.project} /> : null}
            {corners && projection
              ? corners.map((corner) => {
                  const position = projection.project(corner.x, corner.y);
                  return (
                    <g key={corner.number}>
                      <circle cx={position.x} cy={position.y} r="2.2" fill="#f2f5f8" opacity="0.7" />
                      <text x={position.x + 4} y={position.y + 3} fill="#9aa7b4" fontSize="7" fontFamily="monospace">{corner.number}</text>
                    </g>
                  );
                })
              : null}
            {pointA ? (
              <g>
                <circle cx={pointA.x} cy={pointA.y} r="8" fill={a.color} opacity="0.35" filter="url(#glow-a)" />
                <circle cx={pointA.x} cy={pointA.y} r="4" fill={a.color} stroke="#0b0f14" strokeWidth="1.5" />
                <text x={pointA.x + 8} y={pointA.y - 8} fill={a.color} fontSize="10" fontFamily="monospace">{a.code}</text>
              </g>
            ) : null}
            {pointB && b ? (
              <g>
                <circle cx={pointB.x} cy={pointB.y} r="8" fill={b.color} opacity="0.35" filter="url(#glow-a)" />
                <circle cx={pointB.x} cy={pointB.y} r="4" fill={b.color} stroke="#0b0f14" strokeWidth="1.5" />
                <text x={pointB.x + 8} y={pointB.y - 8} fill={b.color} fontSize="10" fontFamily="monospace">{b.code}</text>
              </g>
            ) : null}
          </svg>
        ) : (
          <div className="grid h-64 place-items-center p-6 text-center text-xs text-muted">
            Location samples are unavailable for this lap. Speed, throttle and brake comparison below still works.
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span className="w-16 shrink-0 font-mono text-[10px] text-dim">{time.toFixed(1)} s</span>
        <input
          type="range"
          min={0}
          max={duration}
          step={0.05}
          value={Math.min(time, duration)}
          onChange={(event) => {
            setPlaying(false);
            setTime(Number(event.target.value));
          }}
          className="w-full accent-[var(--cyan)]"
          aria-label="Replay time"
        />
        <span className="w-16 shrink-0 text-right font-mono text-[10px] text-dim">{duration.toFixed(1)} s</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {renderDriverCard(
          a,
          sampleA,
          Math.min(1, time / a.lapSeconds),
          "text-cyan",
          corners && corners.length ? [...corners].reverse().find((corner) => corner.progress <= Math.min(1, time / a.lapSeconds) + 0.005)?.number ?? null : null
        )}
        {b ? renderDriverCard(
          b,
          sampleB,
          Math.min(1, time / b.lapSeconds),
          "text-amber",
          corners && corners.length ? [...corners].reverse().find((corner) => corner.progress <= Math.min(1, time / b.lapSeconds) + 0.005)?.number ?? null : null
        ) : (
          <div className="rounded-lg border border-dashed border-[#354453] p-3 text-[11px] text-muted">Select a second driver to compare.</div>
        )}
      </div>

      <p className="text-[10px] leading-relaxed text-dim">
        The replay maps OpenF1 location samples onto a relative track outline. Coordinate units and orientation are not a surveyed circuit map.
        Each lap starts at zero, so this compares lap execution, not an on-track battle. Corner numbers are geometric detections, not official FIA corner numbers. ERS/boost and battery state are not published by OpenF1 or FastF1, so they are not estimated.
      </p>
    </div>
  );
}
