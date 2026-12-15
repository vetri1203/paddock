"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReplayLapMeta, ReplayLapPayload, ReplaySide } from "@/domain/replay";
import type { Stint } from "@/domain/types";
import { multiSectionOwnership, tyreAgeForLap, compoundForLap } from "@/analytics/telemetry";
import { formatLapTime, cn } from "@/lib/format";
import { PaddockLoader } from "@/components/paddock-loader";
import { StartFinishLine } from "@/components/start-finish-line";
import { DominanceStats } from "@/components/dominance-stats";

export interface ReplayDriverMeta {
  number: number;
  code: string;
  fullName: string;
  team: string;
}

interface RaceReplayProps {
  sessionKey: number;
  circuitName: string;
  drivers: ReplayDriverMeta[];
  lapsByDriver: Record<number, ReplayLapMeta[]>;
  stintsByDriver: Record<number, Stint[]>;
  from: number;
  to: number;
}

const COLORS = ["#42b8d5", "#f2b84b", "#a78bfa", "#24c78b", "#ff6b66", "#f2f5f8"];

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
  if (!found && points[0].seconds <= time + 1) return points[0];
  return found;
}

function drsLabel(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  if (value >= 10) return "On";
  if (value >= 8) return "Eligible";
  return "Off";
}

export function RaceReplay({ sessionKey, circuitName, drivers, lapsByDriver, stintsByDriver, from, to }: RaceReplayProps) {
  const [currentLap, setCurrentLap] = useState(from);
  const [data, setData] = useState<ReplayLapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [speed, setSpeed] = useState(2);
  const [nextState, setNextState] = useState<"idle" | "loading" | "ready">("idle");
  const cache = useRef(new Map<number, ReplayLapPayload | null>());
  const pending = useRef(new Map<number, Promise<ReplayLapPayload | null>>());

  const fetchLap = useCallback(
    async (lap: number): Promise<ReplayLapPayload | null> => {
      if (cache.current.has(lap)) return cache.current.get(lap) ?? null;
      const existing = pending.current.get(lap);
      if (existing) return existing;
      const windows = drivers
        .map((driver) => {
          const meta = lapsByDriver[driver.number]?.find((item) => item.lapNumber === lap);
          return meta ? { driver: driver.number, start: meta.dateStart, duration: meta.lapSeconds } : null;
        })
        .filter((window): window is { driver: number; start: string; duration: number } => window !== null);
      if (windows.length === 0) return null;
      const params = new URLSearchParams({
        session: String(sessionKey),
        lap: String(lap),
        drivers: drivers.map((driver) => driver.number).join(","),
        windows: JSON.stringify(windows)
      });
      const promise = fetch(`/api/replay?${params.toString()}`)
        .then(async (response) => {
          if (!response.ok) throw new Error(`Replay request failed (${response.status}).`);
          return (await response.json()) as ReplayLapPayload;
        })
        .then((payload) => {
          cache.current.set(lap, payload);
          return payload;
        })
        .catch(() => {
          cache.current.set(lap, null);
          return null;
        })
        .finally(() => {
          pending.current.delete(lap);
        });
      pending.current.set(lap, promise);
      return promise;
    },
    [sessionKey, drivers, lapsByDriver]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setTime(0);
    setData(null);
    fetchLap(currentLap).then((payload) => {
      if (cancelled) return;
      if (!payload || payload.sides.length === 0) {
        setError("No replay data for this lap. Try another lap in the range.");
      } else {
        setData(payload);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [currentLap, fetchLap]);

  useEffect(() => {
    const nextLap = currentLap + 1;
    if (nextLap > to) {
      setNextState("idle");
      return;
    }
    if (cache.current.has(nextLap)) {
      setNextState("ready");
      return;
    }
    setNextState("loading");
    let cancelled = false;
    fetchLap(nextLap).then(() => {
      if (!cancelled) setNextState("ready");
    });
    return () => {
      cancelled = true;
    };
  }, [currentLap, to, fetchLap]);

  const lapSeconds = Math.max(0, ...(data?.sides.map((side) => side.lapSeconds) ?? [0]));

  useEffect(() => {
    if (!playing || loading || !data || lapSeconds <= 0) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = ((now - last) / 1000) * speed;
      last = now;
      setTime((current) => Math.min(lapSeconds, current + delta));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, loading, data, lapSeconds, speed]);

  useEffect(() => {
    if (!playing || loading || !data || time < lapSeconds) return;
    if (currentLap < to) {
      setCurrentLap((lap) => lap + 1);
      setTime(0);
    } else {
      setPlaying(false);
    }
  }, [playing, loading, data, time, lapSeconds, currentLap, to]);

  const activeSides = useMemo(() => data?.sides ?? [], [data]);
  const activeDrivers = drivers.filter((driver) => activeSides.some((side) => side.number === driver.number));

  const projection = useMemo(() => {
    const points = activeSides.flatMap((side) => side.location);
    if (points.length === 0) return null;
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const width = 680;
    const height = 420;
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
  }, [activeSides]);

  const referenceSide = activeSides.find((side) => side.location.length > 0) ?? null;
  const locationProgress = useMemo(() => {
    const points = referenceSide?.location ?? [];
    if (points.length === 0) return [];
    const cumulative: number[] = [0];
    for (let index = 1; index < points.length; index += 1) {
      cumulative.push(cumulative[index - 1] + Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y));
    }
    const total = cumulative[cumulative.length - 1] || 1;
    return cumulative.map((value) => value / total);
  }, [referenceSide]);

  const sections = useMemo(() => {
    if (activeSides.length < 2) return [];
    return multiSectionOwnership(activeSides.map((side) => side.samples), 20);
  }, [activeSides]);

  const sectionPaths = useMemo(() => {
    if (!projection || !referenceSide) return [];
    return sections.map((section) => {
      const points = referenceSide.location.filter((_, index) => {
        const progress = locationProgress[index] ?? 0;
        return progress >= Math.max(0, section.fromPct - 0.004) && progress <= Math.min(1, section.toPct + 0.004);
      });
      const path = points
        .map((point, index) => {
          const projected = projection.project(point.x, point.y);
          return `${index === 0 ? "M" : "L"}${projected.x.toFixed(1)},${projected.y.toFixed(1)}`;
        })
        .join(" ");
      return { ...section, path };
    });
  }, [projection, referenceSide, locationProgress, sections]);

  const fullPath = useMemo(() => {
    if (!projection || !referenceSide) return "";
    return referenceSide.location
      .map((point, index) => {
        const projected = projection.project(point.x, point.y);
        return `${index === 0 ? "M" : "L"}${projected.x.toFixed(1)},${projected.y.toFixed(1)}`;
      })
      .join(" ");
  }, [projection, referenceSide]);

  const counts = activeDrivers.map((_, index) => sections.filter((section) => section.owner === index).length);

  function sideFor(number: number): ReplaySide | null {
    return activeSides.find((side) => side.number === number) ?? null;
  }

  function reset() {
    setPlaying(false);
    setCurrentLap(from);
    setTime(0);
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip !text-[9px]">{circuitName}</span>
          <span className="chip !text-[9px]">Lap {currentLap} / {to}</span>
          <span className="chip !text-[9px] !text-cyan">{drivers.length} drivers</span>
          {nextState === "loading" ? <span className="chip !text-[9px] !text-amber">Preloading lap {currentLap + 1}…</span> : null}
          {nextState === "ready" ? <span className="chip !text-[9px] !text-green">Lap {currentLap + 1} ready</span> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn !min-h-8 !px-3 !text-[10px]" onClick={() => setPlaying((value) => !value)}>
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" className="btn !min-h-8 !px-3 !text-[10px]" onClick={reset}>Reset</button>
          <label className="flex items-center gap-1.5 text-[10px] text-dim">
            Speed
            <select className="field !min-h-8 !py-1 !text-[10px]" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} aria-label="Race replay speed">
              <option value={1}>1×</option>
              <option value={1.5}>1.5×</option>
              <option value={2}>2×</option>
              <option value={5}>5×</option>
            </select>
          </label>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_104px]">
        <div className="overflow-hidden rounded-lg border border-border bg-[#0d141b]">
          {loading ? (
            <div className="grid h-[420px] place-items-center p-6">
              <PaddockLoader size="sm" label={`Loading lap ${currentLap}`} detail="Fetching car data and location…" />
            </div>
          ) : error ? (
            <div className="grid h-[420px] place-items-center p-6 text-center text-xs text-muted">{error}</div>
          ) : projection ? (
            <svg viewBox={`0 0 ${projection.width} ${projection.height}`} className="h-auto w-full" role="img" aria-label={`Race replay track for lap ${currentLap}, ${activeDrivers.map((driver) => driver.code).join(" versus ")}.`}>
              <path d={fullPath} fill="none" stroke="#2b3946" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
              {sectionPaths.length > 0
                ? sectionPaths.map((section) => (
                    <path
                      key={section.index}
                      d={section.path}
                      fill="none"
                      stroke={section.owner === null ? "#3a4a59" : COLORS[section.owner % COLORS.length]}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))
                : <path d={fullPath} fill="none" stroke={COLORS[0]} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />}
              {projection && referenceSide && referenceSide.location.length >= 2 ? (
                <StartFinishLine location={referenceSide.location} project={projection.project} />
              ) : null}
              {activeSides.map((side, index) => {
                const point = latestAt(side.location, time);
                if (!point) return null;
                const projected = projection.project(point.x, point.y);
                const driver = drivers.find((item) => item.number === side.number);
                return (
                  <g key={side.number}>
                    <circle cx={projected.x} cy={projected.y} r="4" fill={COLORS[index % COLORS.length]} stroke="#0b0f14" strokeWidth="1.5" />
                    <text x={projected.x + 7} y={projected.y - 7} fill={COLORS[index % COLORS.length]} fontSize="9" fontFamily="monospace">{driver?.code ?? side.number}</text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="grid h-[420px] place-items-center p-6 text-center text-xs text-muted">No location samples for this lap.</div>
          )}
        </div>

        <div className="flex flex-col gap-2 rounded-lg border border-border bg-[#0d141b] p-2">
          {activeDrivers.length >= 2 ? (
            <>
              <div className="flex min-h-[220px] flex-1 gap-2">
                <div className="flex w-3 flex-col overflow-hidden rounded-full bg-[#293541]">
                  {activeDrivers.map((driver, index) => (
                    <div
                      key={driver.number}
                      style={{
                        background: COLORS[index % COLORS.length],
                        height: `${(counts[index] / Math.max(1, sections.length)) * 100}%`
                      }}
                    />
                  ))}
                </div>
                <div className="flex flex-1 flex-col justify-between py-1 text-[8px] text-dim">
                  {activeDrivers.map((driver, index) => (
                    <span key={driver.number} style={{ color: COLORS[index % COLORS.length] }}>{driver.code} · {counts[index]}</span>
                  ))}
                </div>
              </div>
              <span className="text-center text-[8px] uppercase tracking-[0.16em] text-dim">Driver</span>
            </>
          ) : (
            <div className="grid flex-1 place-items-center px-1 text-center text-[9px] text-dim">Select two or more drivers for dominance.</div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="w-14 shrink-0 font-mono text-[10px] text-dim">{time.toFixed(1)} s</span>
        <input
          type="range"
          min={0}
          max={Math.max(0.1, lapSeconds)}
          step={0.05}
          value={Math.min(time, lapSeconds)}
          onChange={(event) => {
            setPlaying(false);
            setTime(Number(event.target.value));
          }}
          className="w-full accent-[var(--cyan)]"
          aria-label="Race replay lap time"
        />
        <span className="w-14 shrink-0 text-right font-mono text-[10px] text-dim">{lapSeconds.toFixed(1)} s</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {activeDrivers.map((driver, index) => {
          const side = sideFor(driver.number);
          const sample = side ? latestAt(side.samples, time) : null;
          const tyreAge = tyreAgeForLap(stintsByDriver[driver.number] ?? [], currentLap);
          const compound = compoundForLap(stintsByDriver[driver.number] ?? [], currentLap);
          return (
            <div key={driver.number} className="rounded-lg border border-border bg-[#101a23] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[index % COLORS.length] }} />
                  <span className="font-heading text-sm font-semibold text-ink">{driver.code}</span>
                </span>
                <span className="font-mono text-[10px] text-muted">{formatLapTime(side?.lapSeconds ?? null)}</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                <div className="flex justify-between gap-2"><span className="text-dim">Speed</span><span className="num text-ink">{sample?.speedKph == null ? "—" : `${Math.round(sample.speedKph)} km/h`}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">Gear</span><span className="num text-ink">{sample?.gear ?? "—"}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">Throttle</span><span className="num text-ink">{sample?.throttlePct == null ? "—" : `${Math.round(sample.throttlePct)}%`}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">Brake</span><span className={cn("num", (sample?.brake ?? 0) >= 50 ? "text-redtext" : "text-ink")}>{(sample?.brake ?? 0) >= 50 ? "On" : "Off"}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">DRS</span><span className="num text-ink">{drsLabel(sample?.drs)}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">Tyre age</span><span className="num text-ink">{tyreAge === null ? "—" : `${tyreAge} laps`}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">Compound</span><span className="num text-ink">{compound ?? "—"}</span></div>
                <div className="flex justify-between gap-2"><span className="text-dim">Clock</span><span className="num text-ink">{time.toFixed(1)} s</span></div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-border bg-[#101a23] p-3">
        <DominanceStats
          drivers={activeDrivers.map((driver, index) => ({ code: driver.code, color: COLORS[index % COLORS.length] }))}
          sections={sections}
          title={`Lap ${currentLap} dominance`}
        />
      </div>

      <p className="text-[10px] leading-relaxed text-dim">
        Each lap is loaded on demand and the next lap is prefetched. Track colours show the fastest selected driver in each equal-distance section.
        Track shape is derived from OpenF1 location, not surveyed geometry. ERS/boost is not published by OpenF1.
      </p>
    </div>
  );
}
