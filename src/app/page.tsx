import Link from "next/link";
import { PageHeader, Panel, StatCard, Badge, EmptyState, ErrorPanel, DataSource } from "@/components/ui";
import { SEASONS, parseSeason } from "@/lib/params";
import { describeError, getSeasonOverview } from "@/services/f1";
import { formatDate, formatPoints, cn } from "@/lib/format";

export const dynamic = "force-dynamic";

function SeasonForm({ season }: { season: number }) {
  return (
    <form method="get" className="flex items-end gap-2" aria-label="Season selection">
      <label className="grid gap-1">
        <span className="label">Season</span>
        <select name="season" defaultValue={season} className="field">
          {SEASONS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="btn">
        Load
      </button>
    </form>
  );
}

export default async function OverviewPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const season = parseSeason(params.season);

  try {
    const data = await getSeasonOverview(season);
    const leader = data.driverStandings[0];
    const second = data.driverStandings[1];
    const constructorLeader = data.constructorStandings[0];
    const constructorSecond = data.constructorStandings[1];
    const podium = data.latestResults.slice(0, 3);
    const fastestLap = data.latestResults.find((result) => result.fastestLapRank === 1);
    const driverGap = leader && second ? leader.points - second.points : null;
    const constructorGap = constructorLeader && constructorSecond ? constructorLeader.points - constructorSecond.points : null;
    const completed = data.completedRaces.length;

    return (
      <>
        <PageHeader
          eyebrow={`Engineering overview / ${season}`}
          title="Race Overview"
          subtitle="Beyond the race. Into the data. Championship context, verified results and data availability in one workspace."
          actions={<SeasonForm season={season} />}
        />

        {data.races.length === 0 ? (
          <Panel title="Season data">
            <EmptyState
              title="No calendar for this season"
              body="Jolpica returned no races for the selected season. Choose another season or retry."
            />
          </Panel>
        ) : (
          <div className="grid gap-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Rounds completed"
                value={`${completed}/${data.races.length}`}
                note={data.latestRace ? `Latest: round ${data.latestRace.round} · ${data.latestRace.name}` : "No completed round yet"}
              />
              <StatCard label="Drivers classified" value={data.driverStandings.length} note="Championship standings" />
              <StatCard label="Constructors" value={data.constructorStandings.length} note="Championship standings" />
              <StatCard
                label="Driver lead"
                value={driverGap === null ? "—" : `${formatPoints(driverGap)} pts`}
                note={leader ? `${leader.driver.fullName} leads` : "Standings unavailable"}
                accent="cyan"
              />
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
              <Panel
                title="Driver championship"
                tag="Jolpica"
                actions={
                  <Link href={`/drivers?season=${season}`} className="text-[11px] font-semibold text-cyan hover:underline">
                    Open drivers
                  </Link>
                }
                bodyClassName="!p-0"
              >
                {data.driverStandings.length === 0 ? (
                  <div className="p-5">
                    <EmptyState title="No standings" body="The provider returned no driver standings for this season." />
                  </div>
                ) : (
                  <div className="scroll-x">
                    <table className="data-table">
                      <caption className="px-4 pt-4">
                        Cumulative points after the latest completed round. Source: Jolpica.
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col" className="w-12">Pos</th>
                          <th scope="col">Driver</th>
                          <th scope="col">Constructor</th>
                          <th scope="col" className="text-right">Wins</th>
                          <th scope="col" className="text-right">Points</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.driverStandings.slice(0, 10).map((standing) => (
                          <tr key={standing.driver.id}>
                            <td className="num text-dim">{standing.position ?? "—"}</td>
                            <td>
                              <Link
                                href={`/drivers?season=${season}&driver=${standing.driver.id}`}
                                className="font-medium text-ink hover:text-cyan"
                              >
                                {standing.driver.fullName}
                              </Link>
                              <span className="ml-2 font-mono text-[10px] text-dim">{standing.driver.code ?? ""}</span>
                            </td>
                            <td className="text-muted">{standing.constructors[0]?.name ?? "—"}</td>
                            <td className="num text-right text-muted">{standing.wins}</td>
                            <td className="num text-right font-semibold text-ink">{formatPoints(standing.points)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className="border-t border-border px-4 py-3 text-[10px] text-dim">
                  Sample size: {data.driverStandings.length} classified drivers · {completed} completed rounds.
                </div>
              </Panel>

              <div className="grid gap-4">
                <Panel title="Latest race" tag="Verified result">
                  {data.latestRace ? (
                    <div>
                      <div className="rounded-lg border border-border bg-gradient-to-br from-[#1c2935] to-[#111820] p-4">
                        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-redtext">
                          Round {data.latestRace.round} / {data.latestRace.circuit.country ?? "—"}
                        </div>
                        <h3 className="mt-1.5 font-heading text-lg font-bold leading-tight text-ink">{data.latestRace.name}</h3>
                        <p className="mt-1 text-[11px] text-muted">
                          {data.latestRace.circuit.name} · {formatDate(data.latestRace.date)}
                        </p>
                        <div className="mt-4 grid gap-2">
                          {podium.length === 0 ? (
                            <div className="text-[11px] text-dim">Classification not returned yet.</div>
                          ) : (
                            podium.map((result, index) => (
                              <div key={result.driver.id} className="flex items-center justify-between gap-3 border-b border-border/60 pb-2 last:border-0 last:pb-0">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className={cn("font-mono text-xs", index === 0 ? "text-amber" : "text-dim")}>{result.position ?? "—"}</span>
                                  <span className="truncate text-xs text-ink">{result.driver.fullName}</span>
                                </div>
                                <span className="shrink-0 font-mono text-[10px] text-muted">
                                  {result.timeText ?? result.status}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-3 text-[11px]">
                        <div className="rounded-lg border border-border p-3">
                          <div className="label">Fastest lap</div>
                          <div className="mt-1.5 font-mono text-sm text-ink">
                            {fastestLap?.fastestLapTimeSeconds
                              ? `${Math.floor(fastestLap.fastestLapTimeSeconds / 60)}:${(fastestLap.fastestLapTimeSeconds % 60).toFixed(3).padStart(6, "0")}`
                              : "—"}
                          </div>
                          <div className="mt-0.5 text-[10px] text-dim">{fastestLap?.driver.code ?? "Not published"}</div>
                        </div>
                        <div className="rounded-lg border border-border p-3">
                          <div className="label">Constructor lead</div>
                          <div className="mt-1.5 font-mono text-sm text-ink">
                            {constructorGap === null ? "—" : `${formatPoints(constructorGap)} pts`}
                          </div>
                          <div className="mt-0.5 truncate text-[10px] text-dim">{constructorLeader?.constructor.name ?? "Standings unavailable"}</div>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link href={`/sessions?season=${season}&round=${data.latestRace.round}`} className="btn !min-h-8 !px-2.5 !text-[10px]">
                          Session detail
                        </Link>
                        <Link href={`/telemetry?year=${season}`} className="btn !min-h-8 !px-2.5 !text-[10px]">
                          Telemetry
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <EmptyState title="No completed race" body="The calendar has no completed rounds yet. Upcoming events are listed in Race Sessions." />
                  )}
                </Panel>

                <Panel title="Engineering signals" tag="Derived">
                  <div className="grid gap-2.5 text-[11px]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted">Drivers within 25 points of the lead</span>
                      <span className="num text-ink">
                        {leader
                          ? data.driverStandings.filter((standing) => leader.points - standing.points <= 25).length
                          : "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted">Most wins</span>
                      <span className="num text-ink">
                        {data.driverStandings.length
                          ? Math.max(...data.driverStandings.map((standing) => standing.wins))
                          : "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted">Telemetry era</span>
                      <span className="text-ink">2023+ sessions</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted">Live timing</span>
                      <Badge tone="amber">Not in MVP</Badge>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-border pt-3 text-[10px] leading-relaxed text-dim">
                    Signals are direct counts or gaps from the standings shown above. No composite score is calculated.
                  </p>
                </Panel>
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <Panel title="Constructor championship" tag="Jolpica" bodyClassName="!p-0">
                <div className="scroll-x">
                  <table className="data-table">
                    <caption className="px-4 pt-4">Points after the latest completed round.</caption>
                    <thead>
                      <tr>
                        <th scope="col" className="w-12">Pos</th>
                        <th scope="col">Constructor</th>
                        <th scope="col" className="text-right">Wins</th>
                        <th scope="col" className="text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.constructorStandings.slice(0, 8).map((standing) => (
                        <tr key={standing.constructor.id}>
                          <td className="num text-dim">{standing.position ?? "—"}</td>
                          <td>
                            <Link
                              href={`/constructors?season=${season}&team=${standing.constructor.id}`}
                              className="text-ink hover:text-cyan"
                            >
                              {standing.constructor.name}
                            </Link>
                          </td>
                          <td className="num text-right text-muted">{standing.wins}</td>
                          <td className="num text-right font-semibold text-ink">{formatPoints(standing.points)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>

              <Panel title="Data availability" tag="Coverage">
                <div className="grid gap-3 text-[11px]">
                  <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3">
                    <div>
                      <div className="font-semibold text-ink">Results and standings</div>
                      <div className="text-dim">Jolpica · historical seasons</div>
                    </div>
                    <Badge tone="green">Available</Badge>
                  </div>
                  <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3">
                    <div>
                      <div className="font-semibold text-ink">Telemetry and stints</div>
                      <div className="text-dim">OpenF1 · 2023 onwards, session dependent</div>
                    </div>
                    <Badge tone="amber">Conditional</Badge>
                  </div>
                  <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3">
                    <div>
                      <div className="font-semibold text-ink">Circuit geometry</div>
                      <div className="text-dim">No verified free geometry source</div>
                    </div>
                    <Badge tone="red">Unavailable</Badge>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-ink">Live timing</div>
                      <div className="text-dim">OpenF1 real-time requires a paid plan</div>
                    </div>
                    <Badge tone="amber">Not in MVP</Badge>
                  </div>
                </div>
                <DataSource>
                  <span>Sources: Jolpica, OpenF1</span>
                  <span>·</span>
                  <span>Cached historical responses</span>
                  <span>·</span>
                  <span>Checked {formatDate(new Date().toISOString().slice(0, 10))}</span>
                </DataSource>
              </Panel>
            </div>
          </div>
        )}
      </>
    );
  } catch (error) {
    return (
      <>
        <PageHeader eyebrow="Engineering overview" title="Race Overview" actions={<SeasonForm season={season} />} />
        <ErrorPanel
          title="Season data could not be loaded"
          body={`${describeError(error)} The selected season is ${season}. Retry with the season selector.`}
        />
      </>
    );
  }
}
