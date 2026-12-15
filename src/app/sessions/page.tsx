import Link from "next/link";
import { Badge, DataSource, EmptyState, ErrorPanel, FieldLabel, PageHeader, Panel, PickerBar, StatCard } from "@/components/ui";
import { SEASONS, parseRound, parseSeason, parseText } from "@/lib/params";
import { describeError, getRaceContext } from "@/services/f1";
import { formatDate, formatLapTime, formatPoints, cn } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SessionsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const season = parseSeason(params.season);
  const round = parseRound(params.round);
  const view =
    parseText(params.view) === "qualifying"
      ? "qualifying"
      : parseText(params.view) === "sprint"
        ? "sprint"
        : parseText(params.view) === "pit"
          ? "pit"
          : "race";

  try {
    const context = await getRaceContext(season, round);
    const race = context.race;
    const winner = (view === "sprint" ? context.sprint : context.results).find((result) => result.position === 1);
    const pole = context.qualifying.find((result) => result.position === 1);
    const fastestLap = context.results.find((result) => result.fastestLapRank === 1);
    const classified = (view === "sprint" ? context.sprint : context.results).filter((result) => result.position !== null).length;
    const totalStops = context.pitStops.length;
    const quickestStop = [...context.pitStops]
      .filter((stop) => stop.durationSeconds !== null)
      .sort((a, b) => (a.durationSeconds ?? 99) - (b.durationSeconds ?? 99))[0];

    return (
      <>
        <PageHeader
          eyebrow={`Weekend intelligence / ${season}`}
          title="Race Sessions"
          subtitle="Session classifications, qualifying and pit-stop records from completed events. Session-level telemetry is available separately where OpenF1 coverage permits."
          actions={<Link href={`/telemetry?year=${season}`} className="btn">Open telemetry</Link>}
        />

        <PickerBar label="Session selection">
          <FieldLabel label="Season">
            <select name="season" defaultValue={season} className="field min-w-28">
              {SEASONS.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Grand Prix" className="min-w-64">
            <select name="round" defaultValue={race.round} className="field w-full">
              {context.races.map((option) => (
                <option key={option.round} value={option.round}>
                  R{option.round} · {option.name}
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Session view">
            <select name="view" defaultValue={view} className="field">
              <option value="race">Race result</option>
              <option value="qualifying">Qualifying</option>
              <option value="pit">Pit stops</option>
            </select>
          </FieldLabel>
        </PickerBar>

        <div className="mt-4 grid gap-4">
          <div className="panel overflow-hidden">
            <div className="grid-bg bg-gradient-to-br from-[#1c2935] via-[#141d27] to-[#111820] p-5 sm:p-7">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-redtext">
                    Round {race.round} / {race.circuit.country ?? "Country unavailable"}
                  </div>
                  <h2 className="mt-2 font-heading text-2xl font-bold text-ink sm:text-3xl">{race.name}</h2>
                  <p className="mt-2 text-xs text-muted">
                    {race.circuit.name} · {race.circuit.locality ?? "Locality unavailable"} · {formatDate(race.date)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="green">Completed</Badge>
                  <Badge tone="cyan">Jolpica verified</Badge>
                  <Badge tone="amber">Telemetry conditional</Badge>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={view === "sprint" ? "Sprint winner" : "Race winner"} value={winner?.driver.code ?? "—"} note={winner ? `${winner.driver.fullName} · ${winner.constructor?.name ?? "—"}` : "Classification unavailable"} accent="cyan" />
            <StatCard label="Pole position" value={pole?.driver.code ?? "—"} note={pole ? `${pole.driver.fullName} · ${formatLapTime(pole.q3Seconds ?? pole.q2Seconds ?? pole.q1Seconds)}` : "Qualifying unavailable"} />
            <StatCard label="Classified" value={`${classified}/${(view === "sprint" ? context.sprint : context.results).length || 0}`} note="Drivers with a finishing position" />
            <StatCard
              label="Quickest pit stop"
              value={quickestStop?.durationSeconds ? `${quickestStop.durationSeconds.toFixed(3)}s` : "—"}
              note={quickestStop ? `${quickestStop.driverId} · provider duration` : "Pit data unavailable"}
              accent="amber"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Session views">
            {[
              { value: "race", label: "Race result", href: `/sessions?season=${season}&round=${race.round}&view=race` },
              { value: "qualifying", label: "Qualifying", href: `/sessions?season=${season}&round=${race.round}&view=qualifying` },
              { value: "sprint", label: "Sprint", href: `/sessions?season=${season}&round=${race.round}&view=sprint` },
              { value: "pit", label: "Pit stops", href: `/sessions?season=${season}&round=${race.round}&view=pit` }
            ].map((tab) => (
              <Link
                key={tab.value}
                href={tab.href}
                role="tab"
                aria-selected={view === tab.value}
                className={cn(
                  "chip",
                  view === tab.value ? "!border-cyan/50 !bg-cyan/10 !text-cyan" : "hover:!border-[#586777] hover:!text-ink"
                )}
              >
                {tab.label}
              </Link>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]">
            <Panel
              title={
                view === "race"
                  ? "Race classification"
                  : view === "qualifying"
                    ? "Qualifying classification"
                    : view === "sprint"
                      ? "Sprint classification"
                      : "Pit-stop records"
              }
              tag="Jolpica"
              bodyClassName="!p-0"
            >
              {view === "race" ? (
                context.results.length === 0 ? (
                  <div className="p-5"><EmptyState title="No race result" body="The provider returned no classification for this round." /></div>
                ) : (
                  <div className="scroll-x">
                    <table className="data-table">
                      <caption className="px-4 pt-4">Official race classification. Time or status is shown as supplied by the provider.</caption>
                      <thead>
                        <tr>
                          <th scope="col" className="w-12">Pos</th>
                          <th scope="col">Driver</th>
                          <th scope="col">Constructor</th>
                          <th scope="col" className="text-right">Grid</th>
                          <th scope="col" className="text-right">Laps</th>
                          <th scope="col">Time / status</th>
                          <th scope="col" className="text-right">Pts</th>
                        </tr>
                      </thead>
                      <tbody>
                        {context.results.map((result) => (
                          <tr key={result.driver.id}>
                            <td className="num text-dim">{result.position ?? result.positionText}</td>
                            <td>
                              <Link href={`/drivers?season=${season}&driver=${result.driver.id}`} className="text-ink hover:text-cyan">
                                {result.driver.fullName}
                              </Link>
                            </td>
                            <td className="text-muted">{result.constructor?.name ?? "—"}</td>
                            <td className="num text-right text-muted">{result.grid ?? "—"}</td>
                            <td className="num text-right text-muted">{result.laps ?? "—"}</td>
                            <td className="font-mono text-[11px] text-muted">{result.timeText ?? result.status}</td>
                            <td className="num text-right text-ink">{formatPoints(result.points)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : null}

              {view === "sprint" ? (
                context.sprint.length === 0 ? (
                  <div className="p-5"><EmptyState title="No sprint result" body="This round has no sprint classification, or the provider did not return one." /></div>
                ) : (
                  <div className="scroll-x">
                    <table className="data-table">
                      <caption className="px-4 pt-4">Sprint classification. Points and status are supplied by Jolpica.</caption>
                      <thead>
                        <tr>
                          <th scope="col" className="w-12">Pos</th>
                          <th scope="col">Driver</th>
                          <th scope="col">Constructor</th>
                          <th scope="col" className="text-right">Grid</th>
                          <th scope="col" className="text-right">Laps</th>
                          <th scope="col">Time / status</th>
                          <th scope="col" className="text-right">Pts</th>
                        </tr>
                      </thead>
                      <tbody>
                        {context.sprint.map((result) => (
                          <tr key={result.driver.id}>
                            <td className="num text-dim">{result.position ?? result.positionText}</td>
                            <td className="text-ink">{result.driver.fullName}</td>
                            <td className="text-muted">{result.constructor?.name ?? "—"}</td>
                            <td className="num text-right text-muted">{result.grid ?? "—"}</td>
                            <td className="num text-right text-muted">{result.laps ?? "—"}</td>
                            <td className="font-mono text-[11px] text-muted">{result.timeText ?? result.status}</td>
                            <td className="num text-right text-ink">{formatPoints(result.points)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : null}

              {view === "qualifying" ? (
                context.qualifying.length === 0 ? (
                  <div className="p-5"><EmptyState title="No qualifying result" body="Qualifying data is not available for this round." /></div>
                ) : (
                  <div className="scroll-x">
                    <table className="data-table">
                      <caption className="px-4 pt-4">Qualifying phases in seconds. Missing phases remain blank; they are not treated as zero.</caption>
                      <thead>
                        <tr>
                          <th scope="col" className="w-12">Pos</th>
                          <th scope="col">Driver</th>
                          <th scope="col">Constructor</th>
                          <th scope="col" className="text-right">Q1</th>
                          <th scope="col" className="text-right">Q2</th>
                          <th scope="col" className="text-right">Q3</th>
                          <th scope="col" className="text-right">Best</th>
                        </tr>
                      </thead>
                      <tbody>
                        {context.qualifying.map((result) => {
                          const best = Math.min(
                            ...[result.q1Seconds, result.q2Seconds, result.q3Seconds].filter((value): value is number => value !== null)
                          );
                          return (
                            <tr key={result.driver.id}>
                              <td className="num text-dim">{result.position ?? "—"}</td>
                              <td className="text-ink">{result.driver.fullName}</td>
                              <td className="text-muted">{result.constructor?.name ?? "—"}</td>
                              <td className="num text-right text-muted">{formatLapTime(result.q1Seconds)}</td>
                              <td className="num text-right text-muted">{formatLapTime(result.q2Seconds)}</td>
                              <td className="num text-right text-muted">{formatLapTime(result.q3Seconds)}</td>
                              <td className="num text-right text-ink">{Number.isFinite(best) ? formatLapTime(best) : "—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              ) : null}

              {view === "pit" ? (
                context.pitStops.length === 0 ? (
                  <div className="p-5"><EmptyState title="No pit-stop records" body="The provider returned no pit stops for this round." /></div>
                ) : (
                  <div className="scroll-x">
                    <table className="data-table">
                      <caption className="px-4 pt-4">
                        Jolpica pit duration includes pit entry, exit and red-flag time. It is a provider composite, not stationary time.
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Driver</th>
                          <th scope="col" className="text-right">Lap</th>
                          <th scope="col" className="text-right">Stop</th>
                          <th scope="col" className="text-right">Duration</th>
                          <th scope="col">Type</th>
                        </tr>
                      </thead>
                      <tbody>
                        {context.pitStops.map((stop, index) => (
                          <tr key={`${stop.driverId}-${stop.lap}-${index}`}>
                            <td className="text-ink">{stop.driverId}</td>
                            <td className="num text-right text-muted">{stop.lap ?? "—"}</td>
                            <td className="num text-right text-muted">{stop.stop ?? "—"}</td>
                            <td className="num text-right text-ink">{stop.durationSeconds === null ? "—" : `${stop.durationSeconds.toFixed(3)} s`}</td>
                            <td className="text-[10px] uppercase tracking-wide text-dim">Provider composite</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : null}

              <DataSource>
                <span>Source: Jolpica</span>
                <span>·</span>
                <span>Round {race.round}</span>
                <span>·</span>
                <span>{formatDate(race.date)}</span>
              </DataSource>
            </Panel>

            <div className="grid gap-4">
              <Panel title="Session context" tag="Observed">
                <dl className="grid gap-3 text-[11px]">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Circuit</dt>
                    <dd className="text-right text-ink">{race.circuit.name}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Locality</dt>
                    <dd className="text-right text-ink">{race.circuit.locality ?? "—"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Country</dt>
                    <dd className="text-right text-ink">{race.circuit.country ?? "—"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Race date</dt>
                    <dd className="text-right text-ink">{formatDate(race.date)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Winner</dt>
                    <dd className="text-right text-ink">{winner?.driver.fullName ?? "—"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Pole</dt>
                    <dd className="text-right text-ink">{pole?.driver.fullName ?? "—"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">Fastest lap</dt>
                    <dd className="text-right font-mono text-ink">{formatLapTime(fastestLap?.fastestLapTimeSeconds)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                    <dt className="text-muted">Pit records</dt>
                    <dd className="text-right text-ink">{totalStops}</dd>
                  </div>
                </dl>
              </Panel>

              <Panel title="Session coverage" tag="Per domain">
                <div className="grid gap-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Race result</span>
                    <Badge tone={context.results.length ? "green" : "amber"}>{context.results.length ? "Available" : "Missing"}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Qualifying</span>
                    <Badge tone={context.qualifying.length ? "green" : "amber"}>{context.qualifying.length ? "Available" : "Missing"}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Sprint</span>
                    <Badge tone={context.sprint.length ? "green" : "amber"}>{context.sprint.length ? "Available" : "Missing"}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Pit stops</span>
                    <Badge tone={context.pitStops.length ? "green" : "amber"}>{context.pitStops.length ? "Available" : "Missing"}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted">Telemetry</span>
                    <Badge tone="cyan">Check in Telemetry</Badge>
                  </div>
                </div>
                <p className="mt-3 border-t border-border pt-3 text-[10px] leading-relaxed text-dim">
                  Jolpica provides classifications and pit records. Car data, stints and weather come from OpenF1 for 2023+ sessions.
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
        <PageHeader eyebrow="Weekend intelligence" title="Race Sessions" />
        <ErrorPanel title="Session data could not be loaded" body={`${describeError(error)} Selected season: ${season}.`} />
      </>
    );
  }
}
