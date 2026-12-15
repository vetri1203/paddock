import Link from "next/link";
import { Badge, DataSource, EmptyState, ErrorPanel, FieldLabel, PageHeader, Panel, PickerBar, StatCard } from "@/components/ui";
import { LapTraceComparison } from "@/components/lap-trace-comparison";
import { TrackReplay } from "@/components/track-replay";
import { TelemetryTabs } from "@/components/telemetry-tabs";
import { SEASONS, parseNumber, parseSeason } from "@/lib/params";
import { describeError } from "@/services/f1";
import { getCarData, getDrivers, getLaps, getLocation, getSessions, getStints, latestSession } from "@/providers/openf1";
import { addDistance, compoundForLap, detectCorners, segmentSummary, timeAtProgress, tyreAgeForLap } from "@/analytics/telemetry";
import { formatLapTime, formatSessionDate, cn } from "@/lib/format";
import type { TelemetrySample } from "@/domain/types";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Telemetry Studio",
  description: "Compare two Formula 1 drivers lap by lap with speed, throttle, brake, gear, DRS, tyre age and a synchronized telemetry-derived track replay."
};

interface DriverLapData {
  samples: TelemetrySample[];
  location: Awaited<ReturnType<typeof getLocation>>;
  distance: ReturnType<typeof addDistance>;
  tyreAge: number | null;
  compound: string | null;
}

function summary(samples: TelemetrySample[]) {
  const speeds = samples.map((sample) => sample.speedKph).filter((value): value is number => value !== null);
  const throttles = samples.map((sample) => sample.throttlePct).filter((value): value is number => value !== null);
  const brakes = samples.map((sample) => sample.brake).filter((value): value is number => value !== null);
  const drs = samples.map((sample) => sample.drs).filter((value): value is number => value !== null);
  let gearChanges = 0;
  for (let index = 1; index < samples.length; index += 1) {
    if (samples[index].gear !== samples[index - 1].gear) gearChanges += 1;
  }
  const average = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);
  return {
    maxSpeed: speeds.length ? Math.max(...speeds) : null,
    averageThrottle: average(throttles),
    brakePct: brakes.length ? (brakes.filter((value) => value >= 50).length / brakes.length) * 100 : null,
    drsPct: drs.length ? (drs.filter((value) => value >= 10).length / drs.length) * 100 : null,
    gearChanges
  };
}

export default async function TelemetryPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const year = parseSeason(params.year);
  const requestedSession = parseNumber(params.session);
  const requestedDriver = parseNumber(params.driver);
  const requestedDriver2 = parseNumber(params.driver2);
  const requestedLap = parseNumber(params.lap);
  const requestedLap2 = parseNumber(params.lap2);

  try {
    const sessions = (await getSessions(year)).filter((session) => !session.cancelled);
    const fallbackSession = latestSession(sessions, ["Race"]) ?? latestSession(sessions, ["Qualifying"]) ?? sessions.at(-1) ?? null;
    const session = sessions.find((item) => item.sessionKey === requestedSession) ?? fallbackSession;

    if (!session) {
      return (
        <>
          <PageHeader eyebrow={`High-frequency data / ${year}`} title="Telemetry Studio" />
          <Panel title="Telemetry availability">
            <EmptyState title="No sessions returned" body="OpenF1 has no sessions for this year. Historical car data begins in 2023." />
          </Panel>
        </>
      );
    }

    const sessionKey = session.sessionKey;
    const drivers = await getDrivers(sessionKey);
    const driverA = drivers.find((driver) => driver.number === requestedDriver) ?? drivers[0] ?? null;
    const driverB =
      drivers.find((driver) => driver.number === requestedDriver2 && driver.number !== driverA?.number) ??
      drivers.find((driver) => driver.number !== driverA?.number) ??
      null;

    const lapsA = driverA ? await getLaps(session.sessionKey, driverA.number) : [];
    const lapsB = driverB ? await getLaps(session.sessionKey, driverB.number) : [];
    const validA = lapsA
      .filter((lap) => lap.lapSeconds !== null && !lap.pitOut && lap.dateStart)
      .sort((x, y) => (x.lapSeconds ?? 999) - (y.lapSeconds ?? 999));
    const validB = lapsB
      .filter((lap) => lap.lapSeconds !== null && !lap.pitOut && lap.dateStart)
      .sort((x, y) => (x.lapSeconds ?? 999) - (y.lapSeconds ?? 999));
    const lapA = validA.find((lap) => lap.lapNumber === requestedLap) ?? validA[0] ?? null;
    const lapB =
      validB.find((lap) => lap.lapNumber === requestedLap2) ??
      validB.find((lap) => lap.lapNumber === lapA?.lapNumber) ??
      validB[0] ??
      null;

    async function load(driverNumber: number | undefined, lap: typeof lapA): Promise<DriverLapData | null> {
      if (!driverNumber || !lap?.dateStart || !lap.lapSeconds) return null;
      const start = new Date(lap.dateStart);
      const end = new Date(start.getTime() + (lap.lapSeconds + 0.8) * 1000);
      const [samples, location, stints] = await Promise.all([
        getCarData(sessionKey, driverNumber, start.toISOString(), end.toISOString(), start.toISOString()),
        getLocation(sessionKey, driverNumber, start.toISOString(), end.toISOString(), start.toISOString()),
        getStints(sessionKey, driverNumber).catch(() => [])
      ]);
      return {
        samples,
        location,
        distance: addDistance(samples),
        tyreAge: tyreAgeForLap(stints, lap.lapNumber),
        compound: compoundForLap(stints, lap.lapNumber)
      };
    }

    const [dataA, dataB] = await Promise.all([load(driverA?.number, lapA), load(driverB?.number, lapB)]);
    const statsA = summary(dataA?.samples ?? []);
    const statsB = summary(dataB?.samples ?? []);

    const segments = Array.from({ length: 10 }, (_, index) => {
      const from = index / 10;
      const to = (index + 1) / 10;
      const segmentA = dataA ? segmentSummary(dataA.distance, from, to) : null;
      const segmentB = dataB ? segmentSummary(dataB.distance, from, to) : null;
      const timeA = dataA ? timeAtProgress(dataA.distance, to) : null;
      const timeB = dataB ? timeAtProgress(dataB.distance, to) : null;
      return { from, to, segmentA, segmentB, delta: timeA !== null && timeB !== null ? timeA - timeB : null };
    });

    const corners = detectCorners(dataA?.location ?? dataB?.location ?? []);

    function sampleAt(samples: TelemetrySample[], seconds: number | null): TelemetrySample | null {
      if (seconds === null) return null;
      let found: TelemetrySample | null = null;
      for (const sample of samples) {
        if (sample.seconds <= seconds) found = sample;
        else break;
      }
      return found;
    }

    const cornerRows = corners.map((corner) => {
      const timeA = dataA ? timeAtProgress(dataA.distance, corner.progress) : null;
      const timeB = dataB ? timeAtProgress(dataB.distance, corner.progress) : null;
      return {
        corner,
        a: sampleAt(dataA?.samples ?? [], timeA),
        b: sampleAt(dataB?.samples ?? [], timeB),
        delta: timeA !== null && timeB !== null ? timeA - timeB : null
      };
    });

    const hasAnyData = Boolean(dataA?.samples.length || dataB?.samples.length);

    return (
      <>
        <PageHeader
          eyebrow={`High-frequency data / ${year}`}
          title="Telemetry Studio"
          subtitle="Compare two drivers lap by lap: synchronized track replay, speed, throttle, brake, gear, DRS, tyre age and estimated-distance segments. Data is shown only where OpenF1 provides it."
          actions={
            <Link href={`/strategy?year=${year}&session=${session.sessionKey}&driver=${driverA?.number ?? ""}`} className="btn">
              Strategy view
            </Link>
          }
        />

        <TelemetryTabs active="lap" year={year} session={session.sessionKey} driver={driverA?.number} driver2={driverB?.number} />

        <PickerBar label="Telemetry comparison selection">
          <FieldLabel label="Season">
            <select name="year" defaultValue={year} className="field min-w-20">
              {SEASONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Session" className="min-w-[230px] flex-1">
            <select name="session" defaultValue={session.sessionKey} className="field w-full">
              {sessions.map((option) => (
                <option key={option.sessionKey} value={option.sessionKey}>
                  {option.dateStart?.slice(0, 10)} · {option.circuitName} · {option.name}
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Driver A" className="min-w-40">
            <select name="driver" defaultValue={driverA?.number ?? ""} className="field w-full">
              {drivers.map((driver) => (
                <option key={driver.number} value={driver.number}>#{driver.number} {driver.code} · {driver.team}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Lap A" className="min-w-36">
            <select name="lap" defaultValue={lapA?.lapNumber ?? ""} className="field w-full">
              {validA.map((lap) => (
                <option key={lap.lapNumber} value={lap.lapNumber}>L{lap.lapNumber} · {formatLapTime(lap.lapSeconds)}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Driver B" className="min-w-40">
            <select name="driver2" defaultValue={driverB?.number ?? ""} className="field w-full">
              {drivers.filter((driver) => driver.number !== driverA?.number).map((driver) => (
                <option key={driver.number} value={driver.number}>#{driver.number} {driver.code} · {driver.team}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Lap B" className="min-w-36">
            <select name="lap2" defaultValue={lapB?.lapNumber ?? ""} className="field w-full">
              {validB.map((lap) => (
                <option key={lap.lapNumber} value={lap.lapNumber}>L{lap.lapNumber} · {formatLapTime(lap.lapSeconds)}</option>
              ))}
            </select>
          </FieldLabel>
        </PickerBar>

        <div className="mt-4 grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Selected laps" value={`${driverA?.code ?? "—"} / ${driverB?.code ?? "—"}`} note={`${formatLapTime(lapA?.lapSeconds)} vs ${formatLapTime(lapB?.lapSeconds)}`} accent="cyan" />
            <StatCard label="Maximum speed" value={`${statsA.maxSpeed === null ? "—" : Math.round(statsA.maxSpeed)} / ${statsB.maxSpeed === null ? "—" : Math.round(statsB.maxSpeed)}`} note={`km/h · A / B · ${(dataA?.samples.length ?? 0)} / ${(dataB?.samples.length ?? 0)} samples`} />
            <StatCard label="Average throttle" value={`${statsA.averageThrottle === null ? "—" : `${statsA.averageThrottle.toFixed(0)}%`} / ${statsB.averageThrottle === null ? "—" : `${statsB.averageThrottle.toFixed(0)}%`}`} note="A / B · across returned samples" />
            <StatCard label="Tyre age" value={`${dataA?.tyreAge ?? "—"} / ${dataB?.tyreAge ?? "—"}`} note={`laps · ${dataA?.compound ?? "—"} / ${dataB?.compound ?? "—"}`} accent="amber" />
          </div>

          <Panel title={hasAnyData ? "Lap trace comparison" : "Telemetry trace"} tag={hasAnyData ? "Animated" : "Coverage check"}>
            {hasAnyData ? (
              <LapTraceComparison
                a={{ code: driverA?.code ?? "A", color: "#42b8d5", samples: dataA?.samples ?? [] }}
                b={dataB?.samples.length ? { code: driverB?.code ?? "B", color: "#f2b84b", samples: dataB.samples } : null}
              />
            ) : (
              <EmptyState
                title="No telemetry for these laps"
                body="OpenF1 did not return car data for the selected session and laps. Race classification and strategy data may still be available."
                action={<Link href={`/sessions?season=${year}`} className="btn">View race results</Link>}
              />
            )}
          </Panel>

          <Panel title="Synchronized track replay" tag="Animated">
            {driverA && lapA && dataA ? (
              <TrackReplay
                key={`${session.sessionKey}-${driverA.number}-${lapA.lapNumber}-${driverB?.number ?? "none"}-${lapB?.lapNumber ?? "none"}`}
                a={{
                  code: driverA.code,
                  name: driverA.fullName,
                  color: "#42b8d5",
                  lapNumber: lapA.lapNumber,
                  lapSeconds: lapA.lapSeconds ?? 0,
                  tyreAge: dataA.tyreAge,
                  compound: dataA.compound,
                  location: dataA.location,
                  samples: dataA.samples
                }}
                b={
                  driverB && lapB && dataB
                    ? {
                        code: driverB.code,
                        name: driverB.fullName,
                        color: "#f2b84b",
                        lapNumber: lapB.lapNumber,
                        lapSeconds: lapB.lapSeconds ?? 0,
                        tyreAge: dataB.tyreAge,
                        compound: dataB.compound,
                        location: dataB.location,
                        samples: dataB.samples
                      }
                    : null
                }
                corners={corners}
              />
            ) : (
              <EmptyState title="Replay unavailable" body="A replay needs two selected drivers with lap data. Adjust the session or driver filters." />
            )}
          </Panel>

          <Panel title="Detected corners" tag={`${corners.length} detected`} bodyClassName="!p-0">
            {corners.length < 3 ? (
              <div className="p-5">
                <EmptyState title="Not enough geometry" body="Corner detection needs location samples for the selected lap. Speed and segment comparison still work." />
              </div>
            ) : (
              <div className="scroll-x">
                <table className="data-table">
                  <caption className="px-4 pt-4">
                    Geometric curvature detections from the location trace, numbered by lap distance. These are not official FIA corner numbers.
                    Speeds are sampled at the detected apex. Negative delta means Driver A reached the corner earlier.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col" className="w-16">Corner</th>
                      <th scope="col" className="text-right">Apex %</th>
                      <th scope="col" className="text-right">A speed</th>
                      <th scope="col" className="text-right">B speed</th>
                      <th scope="col" className="text-right">A gear</th>
                      <th scope="col" className="text-right">B gear</th>
                      <th scope="col" className="text-right">A brake</th>
                      <th scope="col" className="text-right">B brake</th>
                      <th scope="col" className="text-right">A DRS</th>
                      <th scope="col" className="text-right">B DRS</th>
                      <th scope="col" className="text-right">Δ time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cornerRows.map((row) => (
                      <tr key={row.corner.number}>
                        <td className="font-semibold text-ink">T{row.corner.number}</td>
                        <td className="num text-right text-dim">{Math.round(row.corner.progress * 100)}%</td>
                        <td className="num text-right text-ink">{row.a?.speedKph === null || row.a?.speedKph === undefined ? "—" : `${Math.round(row.a.speedKph)} km/h`}</td>
                        <td className="num text-right text-ink">{row.b?.speedKph === null || row.b?.speedKph === undefined ? "—" : `${Math.round(row.b.speedKph)} km/h`}</td>
                        <td className="num text-right text-muted">{row.a?.gear ?? "—"}</td>
                        <td className="num text-right text-muted">{row.b?.gear ?? "—"}</td>
                        <td className={cn("num text-right", (row.a?.brake ?? 0) >= 50 ? "text-redtext" : "text-muted")}>{(row.a?.brake ?? 0) >= 50 ? "On" : "Off"}</td>
                        <td className={cn("num text-right", (row.b?.brake ?? 0) >= 50 ? "text-redtext" : "text-muted")}>{(row.b?.brake ?? 0) >= 50 ? "On" : "Off"}</td>
                        <td className="num text-right text-muted">{row.a?.drs === null || row.a?.drs === undefined ? "—" : row.a.drs >= 10 ? "On" : row.a.drs >= 8 ? "Elig." : "Off"}</td>
                        <td className="num text-right text-muted">{row.b?.drs === null || row.b?.drs === undefined ? "—" : row.b.drs >= 10 ? "On" : row.b.drs >= 8 ? "Elig." : "Off"}</td>
                        <td className={cn("num text-right", row.delta === null ? "text-dim" : row.delta < 0 ? "text-green" : "text-redtext")}>
                          {row.delta === null ? "—" : `${row.delta >= 0 ? "+" : ""}${row.delta.toFixed(3)} s`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <DataSource>
              <span>Detected from OpenF1 location</span>
              <span>·</span>
              <span>Numbered by distance, not official corner names</span>
            </DataSource>
          </Panel>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
            <Panel title="Segment comparison" tag="Estimated distance" bodyClassName="!p-0">
              <div className="scroll-x">
                <table className="data-table">
                  <caption className="px-4 pt-4">
                    Ten equal segments of estimated lap distance, not official corners. Distance is integrated from speed samples. Negative delta means A reached the segment end earlier.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Segment</th>
                      <th scope="col" className="text-right">A speed</th>
                      <th scope="col" className="text-right">B speed</th>
                      <th scope="col" className="text-right">A brake</th>
                      <th scope="col" className="text-right">B brake</th>
                      <th scope="col" className="text-right">A gear</th>
                      <th scope="col" className="text-right">B gear</th>
                      <th scope="col" className="text-right">Δ time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {segments.map((segment, index) => (
                      <tr key={index}>
                        <td className="text-muted">{Math.round(segment.from * 100)}–{Math.round(segment.to * 100)}%</td>
                        <td className="num text-right text-ink">{segment.segmentA?.averageSpeedKph === null || segment.segmentA?.averageSpeedKph === undefined ? "—" : `${Math.round(segment.segmentA.averageSpeedKph)} km/h`}</td>
                        <td className="num text-right text-ink">{segment.segmentB?.averageSpeedKph === null || segment.segmentB?.averageSpeedKph === undefined ? "—" : `${Math.round(segment.segmentB.averageSpeedKph)} km/h`}</td>
                        <td className="num text-right text-muted">{segment.segmentA?.brakeSamplePct === null || segment.segmentA?.brakeSamplePct === undefined ? "—" : `${Math.round(segment.segmentA.brakeSamplePct)}%`}</td>
                        <td className="num text-right text-muted">{segment.segmentB?.brakeSamplePct === null || segment.segmentB?.brakeSamplePct === undefined ? "—" : `${Math.round(segment.segmentB.brakeSamplePct)}%`}</td>
                        <td className="num text-right text-muted">{segment.segmentA?.gear ?? "—"}</td>
                        <td className="num text-right text-muted">{segment.segmentB?.gear ?? "—"}</td>
                        <td className={cn("num text-right", segment.delta === null ? "text-dim" : segment.delta < 0 ? "text-green" : "text-redtext")}>
                          {segment.delta === null ? "—" : `${segment.delta >= 0 ? "+" : ""}${segment.delta.toFixed(3)} s`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <DataSource>
                <span>Source: OpenF1 car_data + location</span>
                <span>·</span>
                <span>Distance is estimated by speed integration</span>
                <span>·</span>
                <span>{formatSessionDate(session.dateStart)}</span>
              </DataSource>
            </Panel>

            <div className="grid gap-4">
              <Panel title="Session context" tag="OpenF1">
                <dl className="grid gap-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-3"><dt className="text-muted">Session</dt><dd className="text-right text-ink">{session.name}</dd></div>
                  <div className="flex items-center justify-between gap-3"><dt className="text-muted">Circuit</dt><dd className="text-right text-ink">{session.circuitName}</dd></div>
                  <div className="flex items-center justify-between gap-3"><dt className="text-muted">Start</dt><dd className="text-right text-ink">{formatSessionDate(session.dateStart)}</dd></div>
                  <div className="flex items-center justify-between gap-3"><dt className="text-muted">Driver A</dt><dd className="text-right text-ink">{driverA ? `${driverA.code} · ${driverA.team}` : "—"}</dd></div>
                  <div className="flex items-center justify-between gap-3"><dt className="text-muted">Driver B</dt><dd className="text-right text-ink">{driverB ? `${driverB.code} · ${driverB.team}` : "—"}</dd></div>
                </dl>
              </Panel>

              <Panel title="Comparison signals" tag="Derived">
                <div className="grid gap-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Braking sample share</span>
                    <span className="num text-ink">{statsA.brakePct === null ? "—" : `${Math.round(statsA.brakePct)}%`} / {statsB.brakePct === null ? "—" : `${Math.round(statsB.brakePct)}%`}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">DRS-on sample share</span>
                    <span className="num text-ink">{statsA.drsPct === null ? "—" : `${Math.round(statsA.drsPct)}%`} / {statsB.drsPct === null ? "—" : `${Math.round(statsB.drsPct)}%`}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Gear changes</span>
                    <span className="num text-ink">{statsA.gearChanges} / {statsB.gearChanges}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Location samples</span>
                    <span className="num text-ink">{dataA?.location.length ?? 0} / {dataB?.location.length ?? 0}</span>
                  </div>
                </div>
                <p className="mt-3 border-t border-border pt-3 text-[9px] leading-relaxed text-dim">
                  A / B values. DRS uses the provider code family ≥10 as on. ERS, battery, fuel and setup are not available.
                </p>
              </Panel>

              <Panel title="Energy deployment (ERS / boost)" tag="Unavailable">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted">ERS state / battery / boost</span>
                  <Badge tone="red">Not published</Badge>
                </div>
                <p className="mt-3 text-[10px] leading-relaxed text-dim">
                  OpenF1 car data exposes speed, throttle, brake, gear, RPM and DRS. FastF1&apos;s telemetry exposes the same public channels;
                  neither publishes ERS deployment, battery state or a boost flag. PADDOCK does not estimate them from speed or throttle.
                </p>
                <ul className="mt-2 grid gap-1 text-[9px] leading-relaxed text-dim">
                  <li>· Observed: speed, throttle, brake, gear, RPM, DRS.</li>
                  <li>· Derived: distance, corners, time deltas.</li>
                  <li>· Unavailable: ERS, battery, boost, fuel, setup.</li>
                </ul>
              </Panel>

              <Panel title="Coverage and method" tag="Read me">
                <div className="grid gap-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2"><span className="text-muted">Car data</span><Badge tone={hasAnyData ? "green" : "red"}>{hasAnyData ? "Available" : "Unavailable"}</Badge></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-muted">Location</span><Badge tone={dataA?.location.length || dataB?.location.length ? "green" : "amber"}>{dataA?.location.length || dataB?.location.length ? "Available" : "Unavailable"}</Badge></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-muted">Distance</span><Badge tone="amber">Estimated</Badge></div>
                  <div className="flex items-center justify-between gap-2"><span className="text-muted">Sample rate</span><Badge tone="cyan">≈ 3.7 Hz</Badge></div>
                </div>
                <p className="mt-3 border-t border-border pt-3 text-[10px] leading-relaxed text-dim">
                  Track shape is derived from location samples; coordinate units are not verified. Segment boundaries are equal-distance
                  estimates, not official corners. No missing channel is interpolated.
                </p>
              </Panel>
            </div>
          </div>
        </div>
      </>
    );
  } catch (error) {
    return (
      <>
        <PageHeader eyebrow="High-frequency data" title="Telemetry Studio" />
        <ErrorPanel title="Telemetry could not be loaded" body={`${describeError(error)} Selected season: ${year}.`} />
      </>
    );
  }
}
