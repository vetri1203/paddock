import Link from "next/link";
import { Badge, DataSource, EmptyState, ErrorPanel, FieldLabel, PageHeader, Panel, PickerBar, StatCard } from "@/components/ui";
import { Sparkline } from "@/components/charts/sparkline";
import { SEASONS, parseNumber, parseSeason } from "@/lib/params";
import { describeError } from "@/services/f1";
import { getDrivers, getLaps, getPitStops, getSessions, getStints, getWeather, latestSession } from "@/providers/openf1";
import { paceSummary } from "@/analytics/pace";
import { compoundLabel, compoundTone, formatLapTime, cn } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StrategyPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const year = parseSeason(params.year);
  const requestedSession = parseNumber(params.session);
  const requestedDriver = parseNumber(params.driver);

  try {
    const sessions = (await getSessions(year)).filter((session) => !session.cancelled);
    const fallback = latestSession(sessions, ["Race"]) ?? sessions.at(-1) ?? null;
    const session = sessions.find((item) => item.sessionKey === requestedSession) ?? fallback;
    if (!session) {
      return (
        <>
          <PageHeader eyebrow={`Race execution / ${year}`} title="Strategy" />
          <Panel title="Strategy data"><EmptyState title="No sessions" body="OpenF1 has no sessions for this year." /></Panel>
        </>
      );
    }

    const drivers = await getDrivers(session.sessionKey);
    const selectedDriver = drivers.find((driver) => driver.number === requestedDriver) ?? drivers[0] ?? null;
    const [stints, pitStops, laps, weather] = selectedDriver
      ? await Promise.all([
          getStints(session.sessionKey, selectedDriver.number),
          getPitStops(session.sessionKey, selectedDriver.number),
          getLaps(session.sessionKey, selectedDriver.number),
          getWeather(session.sessionKey).catch(() => [])
        ])
      : [[], [], [], []];

    const pace = paceSummary(laps, { excludeFirstLap: true });
    const cleanLaps = laps
      .filter((lap) => lap.lapSeconds !== null && !lap.pitOut && lap.lapNumber !== 1)
      .sort((a, b) => a.lapNumber - b.lapNumber);
    const pacePoints = cleanLaps.map((lap) => ({ label: `L${lap.lapNumber}`, value: Number((lap.lapSeconds ?? 0).toFixed(3)) }));
    const maxLap = Math.max(1, ...stints.map((stint) => stint.lapEnd), ...laps.map((lap) => lap.lapNumber));
    const totalStintLaps = stints.reduce((sum, stint) => sum + (stint.lapEnd - stint.lapStart + 1), 0);
    const longestStint = stints.reduce((best, stint) => Math.max(best, stint.lapEnd - stint.lapStart + 1), 0);
    const airTemperature = weather.map((sample) => sample.airTemperatureC).filter((value): value is number => value !== null);
    const trackTemperature = weather.map((sample) => sample.trackTemperatureC).filter((value): value is number => value !== null);
    const average = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null);
    const rain = weather.some((sample) => (sample.rainfall ?? 0) > 0);

    return (
      <>
        <PageHeader
          eyebrow={`Race execution / ${year}`}
          title="Strategy"
          subtitle="Observed stints, compounds and pit events, separated from the derived pace summary. Missing compound or duration fields remain missing."
          actions={<Link href={`/telemetry?year=${year}&session=${session.sessionKey}&driver=${selectedDriver?.number ?? ""}`} className="btn">Telemetry</Link>}
        />

        <PickerBar label="Strategy selection">
          <FieldLabel label="Season">
            <select name="year" defaultValue={year} className="field min-w-24">
              {SEASONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Session" className="min-w-[260px] flex-1">
            <select name="session" defaultValue={session.sessionKey} className="field w-full">
              {sessions.map((option) => (
                <option key={option.sessionKey} value={option.sessionKey}>
                  {option.dateStart?.slice(0, 10)} · {option.circuitName} · {option.name}
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Driver" className="min-w-48">
            <select name="driver" defaultValue={selectedDriver?.number ?? ""} className="field w-full">
              {drivers.map((driver) => (
                <option key={driver.number} value={driver.number}>
                  #{driver.number} {driver.code} · {driver.team}
                </option>
              ))}
            </select>
          </FieldLabel>
        </PickerBar>

        <div className="mt-4 grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Stints" value={stints.length} note={`${totalStintLaps} recorded stint laps`} accent="cyan" />
            <StatCard label="Pit stops" value={pitStops.length} note="OpenF1 pit events for this driver" />
            <StatCard label="Median clean pace" value={pace.medianSeconds === null ? "—" : formatLapTime(pace.medianSeconds)} note={`${pace.sampleSize} clean laps`} />
            <StatCard label="Consistency (MAD)" value={pace.madSeconds === null ? "—" : `${pace.madSeconds.toFixed(3)} s`} note="Lower is more consistent" accent="amber" />
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
            <Panel title="Stint timeline" tag="Observed" bodyClassName="!p-0">
              {stints.length === 0 ? (
                <div className="p-5"><EmptyState title="No stint data" body="OpenF1 returned no stints for this driver and session. Compound analysis is unavailable." /></div>
              ) : (
                <div className="p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between text-[10px] text-dim">
                    <span>Lap 1</span>
                    <span>Lap {maxLap}</span>
                  </div>
                  <div className="grid gap-3">
                    {stints.map((stint) => {
                      const width = ((stint.lapEnd - stint.lapStart + 1) / maxLap) * 100;
                      const offset = ((stint.lapStart - 1) / maxLap) * 100;
                      return (
                        <div key={stint.stintNumber}>
                          <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
                            <span className="text-muted">Stint {stint.stintNumber}</span>
                            <span className="font-mono text-dim">
                              L{stint.lapStart}–{stint.lapEnd} · {stint.lapEnd - stint.lapStart + 1} laps
                            </span>
                          </div>
                          <div className="relative h-6 overflow-hidden rounded-md bg-raised">
                            <div
                              className={cn("absolute inset-y-0 flex items-center justify-center rounded-md border text-[9px] font-bold uppercase tracking-wide", compoundTone(stint.compound))}
                              style={{ left: `${offset}%`, width: `${Math.max(width, 4)}%` }}
                              title={`${compoundLabel(stint.compound)} · laps ${stint.lapStart}–${stint.lapEnd}`}
                            >
                              {stint.compound.slice(0, 1)}
                            </div>
                          </div>
                          <div className="mt-1 text-[9px] text-dim">
                            {compoundLabel(stint.compound)} · tyre age at start {stint.tyreAgeAtStart ?? "—"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-5 border-t border-border pt-3">
                    <div className="label mb-2">Pit events</div>
                    {pitStops.length === 0 ? (
                      <p className="text-[11px] text-muted">No pit events returned.</p>
                    ) : (
                      <div className="scroll-x">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th scope="col" className="text-right">Lap</th>
                              <th scope="col" className="text-right">Stop (s)</th>
                              <th scope="col" className="text-right">Lane (s)</th>
                              <th scope="col" className="text-right">Pit duration (s)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pitStops.map((stop, index) => (
                              <tr key={`${stop.lap}-${index}`}>
                                <td className="num text-right text-ink">{stop.lap ?? "—"}</td>
                                <td className="num text-right text-muted">{stop.stopDurationSeconds === null ? "—" : stop.stopDurationSeconds.toFixed(3)}</td>
                                <td className="num text-right text-muted">{stop.laneDurationSeconds === null ? "—" : stop.laneDurationSeconds.toFixed(1)}</td>
                                <td className="num text-right text-muted">{stop.pitDurationSeconds === null ? "—" : stop.pitDurationSeconds.toFixed(1)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <p className="mt-2 text-[9px] leading-relaxed text-dim">
                      Stop, lane and pit duration are distinct provider fields. A null stop duration is not replaced by lane time.
                    </p>
                  </div>
                </div>
              )}
            </Panel>

            <div className="grid gap-4">
              <Panel title="Race pace by lap" tag="Derived">
                {pacePoints.length >= 2 ? (
                  <Sparkline title="Clean lap pace" points={pacePoints} unit="s" />
                ) : (
                  <EmptyState title="Insufficient laps" body="At least two clean laps are needed for a pace trend." />
                )}
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-[10px]">
                  <div>
                    <div className="label">Sample</div>
                    <div className="mt-1 num text-ink">{pace.sampleSize} laps</div>
                  </div>
                  <div>
                    <div className="label">Longest stint</div>
                    <div className="mt-1 num text-ink">{longestStint} laps</div>
                  </div>
                </div>
                <ul className="mt-3 grid gap-1 text-[9px] leading-relaxed text-dim">
                  {pace.limitations.map((limitation) => (
                    <li key={limitation}>· {limitation}</li>
                  ))}
                </ul>
              </Panel>

              <Panel title="Conditions" tag="Weather">
                <div className="grid gap-3 text-[11px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Air temperature</span>
                    <span className="num text-ink">{average(airTemperature) === null ? "—" : `${average(airTemperature)?.toFixed(1)} °C`}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Track temperature</span>
                    <span className="num text-ink">{average(trackTemperature) === null ? "—" : `${average(trackTemperature)?.toFixed(1)} °C`}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Rainfall</span>
                    <Badge tone={rain ? "amber" : "green"}>{rain ? "Detected" : "None detected"}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Weather samples</span>
                    <span className="num text-ink">{weather.length}</span>
                  </div>
                </div>
                <p className="mt-3 border-t border-border pt-3 text-[9px] leading-relaxed text-dim">
                  Session averages from OpenF1 weather samples. They describe conditions, not tyre behaviour.
                </p>
              </Panel>

              <Panel title="Interpretation boundary" tag="Caveat">
                <p className="text-[10px] leading-relaxed text-dim">
                  Stint boundaries and compounds are observed. Median pace and consistency are derived with the limitations listed.
                  No undercut verdict is shown because the session&apos;s interval data has not been validated for this view.
                </p>
                <DataSource>
                  <span>OpenF1 stints · pit · laps · weather</span>
                  <span>·</span>
                  <span>{stints.length} observed stints</span>
                </DataSource>
              </Panel>
            </div>
          </div>
        </div>
      </>
    );
  } catch (error) {
    return (
      <>
        <PageHeader eyebrow="Race execution" title="Strategy" />
        <ErrorPanel title="Strategy data could not be loaded" body={`${describeError(error)} Selected season: ${year}.`} />
      </>
    );
  }
}
