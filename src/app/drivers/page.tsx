import Link from "next/link";
import { EmptyState, ErrorPanel, PageHeader, Panel, PickerBar, StatCard, Badge, FieldLabel, DataSource } from "@/components/ui";
import { Sparkline } from "@/components/charts/sparkline";
import { ComparisonLines } from "@/components/charts/comparison-lines";
import { SEASONS, parseRound, parseSeason, parseText } from "@/lib/params";
import { describeError, getDriverContext } from "@/services/f1";
import { getDriverResults, getQualifyingResults, getRaces } from "@/providers/jolpica";
import { formatLapTime, formatPoints, cn } from "@/lib/format";
import { pointsProgression, positionsGained, bestQualifyingLap } from "@/analytics/pace";
import type { QualifyingResult, RaceResult } from "@/domain/types";

export const dynamic = "force-dynamic";

const BUCKETS = [
  { label: "P1", test: (position: number) => position === 1 },
  { label: "P2", test: (position: number) => position === 2 },
  { label: "P3", test: (position: number) => position === 3 },
  { label: "P4–5", test: (position: number) => position >= 4 && position <= 5 },
  { label: "P6–10", test: (position: number) => position >= 6 && position <= 10 },
  { label: "P11–20", test: (position: number) => position >= 11 && position <= 20 }
];

function seasonStats(results: RaceResult[]) {
  const finished = results.filter((result) => result.position !== null);
  return {
    finished,
    wins: finished.filter((result) => result.position === 1).length,
    podiums: finished.filter((result) => (result.position ?? 99) <= 3).length,
    dnfs: results.filter((result) => result.position === null).length,
    averageFinish: finished.length
      ? finished.reduce((sum, result) => sum + (result.position ?? 0), 0) / finished.length
      : null
  };
}

export default async function DriversPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const season = parseSeason(params.season);
  const driverId = parseText(params.driver);
  const compareId = parseText(params.compare);
  const round = parseRound(params.round);
  const view = parseText(params.view) === "qualifying" ? "qualifying" : "race";

  try {
    const [data, races] = await Promise.all([getDriverContext(season, driverId), getRaces(season)]);
    const standing = data.selectedStanding;
    const compareStanding = compareId && compareId !== standing?.driver.id ? data.standings.find((item) => item.driver.id === compareId) ?? null : null;
    const [compareResults, roundQualifying] = await Promise.all([
      compareStanding ? getDriverResults(season, compareStanding.driver.id) : Promise.resolve([]),
      round ? getQualifyingResults(season, round).catch(() => []) : Promise.resolve([])
    ]);

    const results = [...data.results].sort((a, b) => (a.round ?? 0) - (b.round ?? 0));
    const a = seasonStats(results);
    const b = seasonStats(compareResults);
    const team = standing?.constructors[0]?.name ?? "Constructor unavailable";
    const compareTeam = compareStanding?.constructors[0]?.name ?? "Constructor unavailable";

    const progressionA = pointsProgression(round ? results.filter((result) => (result.round ?? 0) <= round) : results).map((point) => ({ label: `R${point.round}`, value: point.points }));
    const progressionB = pointsProgression(round ? compareResults.filter((result) => (result.round ?? 0) <= round) : compareResults).map((point) => ({ label: `R${point.round}`, value: point.points }));

    const bucketsA = BUCKETS.map((bucket) => ({ label: bucket.label, count: a.finished.filter((result) => bucket.test(result.position ?? 99)).length }));
    const bucketsB = BUCKETS.map((bucket) => ({ label: bucket.label, count: b.finished.filter((result) => bucket.test(result.position ?? 99)).length }));
    const maxBucket = Math.max(1, ...bucketsA.map((bucket) => bucket.count), ...bucketsB.map((bucket) => bucket.count));

    const filteredA = round ? results.filter((result) => result.round === round) : results;
    const filteredB = round ? compareResults.filter((result) => result.round === round) : compareResults;
    const selectedRace = round ? races.find((race) => race.round === round) ?? null : null;

    const aByRound = new Map<number, RaceResult>();
    for (const result of filteredA) if (result.round !== null) aByRound.set(result.round, result);
    const bByRound = new Map<number, RaceResult>();
    for (const result of filteredB) if (result.round !== null) bByRound.set(result.round, result);
    const comparisonRounds = [...new Set([...aByRound.keys(), ...bByRound.keys()])]
      .sort((x, y) => x - y)
      .map((roundNumber) => ({ round: roundNumber, a: aByRound.get(roundNumber) ?? null, b: bByRound.get(roundNumber) ?? null }));
    const shared = comparisonRounds.filter((item) => item.a?.position != null && item.b?.position != null);
    const aAhead = shared.filter((item) => (item.a?.position ?? 99) < (item.b?.position ?? 99)).length;
    const bAhead = shared.filter((item) => (item.a?.position ?? 99) > (item.b?.position ?? 99)).length;

    const qA = standing ? roundQualifying.find((result) => result.driver.id === standing.driver.id) ?? null : null;
    const qB = compareStanding ? roundQualifying.find((result) => result.driver.id === compareStanding.driver.id) ?? null : null;
    const bestA = qA ? bestQualifyingLap(qA) : null;
    const bestB = qB ? bestQualifyingLap(qB) : null;

    const query = (overrides: Record<string, string | number | undefined>) => {
      const next = new URLSearchParams();
      next.set("season", String(season));
      if (standing) next.set("driver", standing.driver.id);
      if (compareStanding) next.set("compare", compareStanding.driver.id);
      if (round) next.set("round", String(round));
      next.set("view", view);
      for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      return `/drivers?${next.toString()}`;
    };

    return (
      <>
        <PageHeader
          eyebrow={`Performance analysis / ${season}`}
          title="Drivers"
          subtitle="Compare two drivers across every season section, filter to a Grand Prix, and drill into race or qualifying results. Metrics use only provider fields."
          actions={<Link href={`/telemetry?year=${season}${compareStanding ? `&compareDriver=${compareStanding.driver.number ?? ""}` : ""}`} className="btn">Open lap comparison</Link>}
        />

        <PickerBar label="Driver comparison filters">
          <FieldLabel label="Season">
            <select name="season" defaultValue={season} className="field min-w-24">
              {SEASONS.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Driver A" className="min-w-52">
            <select name="driver" defaultValue={standing?.driver.id ?? ""} className="field w-full">
              {data.standings.map((item) => (
                <option key={item.driver.id} value={item.driver.id}>
                  {item.driver.fullName} ({item.driver.code ?? "—"})
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Driver B" className="min-w-52">
            <select name="compare" defaultValue={compareStanding?.driver.id ?? ""} className="field w-full">
              <option value="">No comparison</option>
              {data.standings
                .filter((item) => item.driver.id !== standing?.driver.id)
                .map((item) => (
                  <option key={item.driver.id} value={item.driver.id}>
                    {item.driver.fullName} ({item.driver.code ?? "—"})
                  </option>
                ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Grand Prix" className="min-w-64">
            <select name="round" defaultValue={round ?? ""} className="field w-full">
              <option value="">All season</option>
              {races.map((race) => (
                <option key={race.round} value={race.round}>
                  R{race.round} · {race.name}
                </option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Session">
            <select name="view" defaultValue={view} className="field">
              <option value="race">Race</option>
              <option value="qualifying">Qualifying</option>
            </select>
          </FieldLabel>
        </PickerBar>

        {!standing ? (
          <div className="mt-4">
            <Panel title="Driver selection">
              <EmptyState title="No drivers returned" body="Jolpica returned no driver standings for this season." />
            </Panel>
          </div>
        ) : (
          <div className="mt-4 grid gap-4">
            <div className="grid gap-3 lg:grid-cols-2">
              {[standing, compareStanding].filter(Boolean).map((profile, index) => {
                if (!profile) return null;
                const stats = index === 0 ? a : b;
                return (
                  <div key={profile.driver.id} className="panel panel-pad">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-xl border font-heading text-lg font-bold", index === 0 ? "border-cyan/40 bg-cyan/10 text-cyan" : "border-amber/40 bg-amber/10 text-amber")}>
                          {profile.driver.code ?? profile.driver.lastName.slice(0, 3).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="truncate font-heading text-lg font-bold text-ink">{profile.driver.fullName}</h2>
                            <Badge tone={index === 0 ? "cyan" : "amber"}>Driver {index === 0 ? "A" : "B"}</Badge>
                          </div>
                          <div className="mt-1 truncate text-[10px] text-muted">
                            {index === 0 ? team : compareTeam} · P{profile.position ?? "—"} · {formatPoints(profile.points)} pts
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="label">Wins</div>
                        <div className="num text-xl text-ink">{stats.wins}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Driver A points" value={formatPoints(standing.points)} note={`${a.wins} wins · ${a.podiums} podiums`} accent="cyan" />
              <StatCard label="Driver B points" value={compareStanding ? formatPoints(compareStanding.points) : "—"} note={compareStanding ? `${b.wins} wins · ${b.podiums} podiums` : "Select a second driver"} accent="amber" />
              <StatCard label="Finish head-to-head" value={compareStanding ? `${aAhead}–${bAhead}` : "—"} note={`${shared.length} shared classified rounds`} />
              <StatCard label="Points gap" value={compareStanding ? `${formatPoints(standing.points - compareStanding.points)} pts` : "—"} note={compareStanding ? `${standing.driver.code ?? "A"} minus ${compareStanding.driver.code ?? "B"}` : "No comparison selected"} />
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
              <Panel title={compareStanding ? "Points progression — both drivers" : "Points progression"} tag="Derived">
                {compareStanding ? (
                  <ComparisonLines
                    title="Cumulative points"
                    unit="pts"
                    series={[
                      { name: `${standing.driver.code ?? "A"} · ${standing.driver.lastName}`, color: "#42b8d5", points: progressionA },
                      { name: `${compareStanding.driver.code ?? "B"} · ${compareStanding.driver.lastName}`, color: "#f2b84b", points: progressionB }
                    ]}
                  />
                ) : (
                  <Sparkline title="Cumulative points" points={progressionA} unit="pts" />
                )}
                <p className="mt-3 border-t border-border pt-3 text-[10px] leading-relaxed text-dim">
                  Cumulative race points by round from classified results. Sprint points may be absent from this endpoint.
                </p>
              </Panel>

              <Panel title="Finishing distribution" tag="Count">
                <div className="grid gap-3">
                  {BUCKETS.map((bucket, index) => (
                    <div key={bucket.label} className="grid grid-cols-[42px_1fr_34px] items-center gap-2 text-[10px]">
                      <span className="font-mono text-dim">{bucket.label}</span>
                      <div className="grid gap-1">
                        <div className="h-1.5 overflow-hidden rounded-full bg-raised">
                          <div className="h-full rounded-full bg-cyan" style={{ width: `${(bucketsA[index].count / maxBucket) * 100}%` }} />
                        </div>
                        {compareStanding ? (
                          <div className="h-1.5 overflow-hidden rounded-full bg-raised">
                            <div className="h-full rounded-full bg-amber" style={{ width: `${(bucketsB[index].count / maxBucket) * 100}%` }} />
                          </div>
                        ) : null}
                      </div>
                      <span className="num text-right text-ink">{bucketsA[index].count}{compareStanding ? `/${bucketsB[index].count}` : ""}</span>
                    </div>
                  ))}
                  <div className="mt-1 flex items-center justify-between border-t border-border pt-3 text-[11px]">
                    <span className="text-muted">Retirements / unclassified</span>
                    <span className="num text-ink">{a.dnfs}{compareStanding ? `/${b.dnfs}` : ""}</span>
                  </div>
                  {compareStanding ? (
                    <div className="flex items-center gap-4 text-[9px] text-dim">
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-3 rounded bg-cyan" /> {standing.driver.code}</span>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-3 rounded bg-amber" /> {compareStanding.driver.code}</span>
                    </div>
                  ) : null}
                </div>
              </Panel>
            </div>

            {compareStanding ? (
              <Panel title={selectedRace ? `Head-to-head · ${selectedRace.name}` : "Season head-to-head"} tag="Race results">
                <div className="scroll-x">
                  <table className="data-table">
                    <caption className="px-4 pt-2">
                      Finish positions where both drivers are represented. A dash means the driver has no result for that round.
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col" className="w-12">Rnd</th>
                        <th scope="col">Grand Prix</th>
                        <th scope="col" className="text-right">{standing.driver.code ?? "A"} finish</th>
                        <th scope="col" className="text-right">{compareStanding.driver.code ?? "B"} finish</th>
                        <th scope="col" className="text-right">A pts</th>
                        <th scope="col" className="text-right">B pts</th>
                        <th scope="col">Ahead</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonRounds.length === 0 ? (
                        <tr><td colSpan={7} className="py-6 text-center text-muted">No shared rounds for this filter.</td></tr>
                      ) : (
                        comparisonRounds.map((item) => {
                          const winner = item.a?.position != null && item.b?.position != null
                            ? (item.a.position < item.b.position ? standing.driver.code : item.a.position > item.b.position ? compareStanding.driver.code : "Tie")
                            : "—";
                          return (
                            <tr key={item.round}>
                              <td className="num text-dim">{item.round}</td>
                              <td className="text-ink">{item.a?.raceName ?? item.b?.raceName ?? `Round ${item.round}`}</td>
                              <td className="num text-right text-ink">{item.a?.position ?? item.a?.positionText ?? "—"}</td>
                              <td className="num text-right text-ink">{item.b?.position ?? item.b?.positionText ?? "—"}</td>
                              <td className="num text-right text-muted">{item.a ? formatPoints(item.a.points) : "—"}</td>
                              <td className="num text-right text-muted">{item.b ? formatPoints(item.b.points) : "—"}</td>
                              <td className={cn("text-[10px] font-bold uppercase", winner === standing.driver.code ? "text-cyan" : winner === compareStanding.driver.code ? "text-amber" : "text-dim")}>{winner}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  <Link href={query({ view: "race" })} className={cn("chip", view === "race" && "!border-cyan/50 !bg-cyan/10 !text-cyan")}>Race view</Link>
                  <Link href={query({ view: "qualifying" })} className={cn("chip", view === "qualifying" && "!border-cyan/50 !bg-cyan/10 !text-cyan")}>Qualifying view</Link>
                  {round ? <Link href={query({ round: undefined })} className="chip">Clear Grand Prix</Link> : null}
                </div>
              </Panel>
            ) : null}

            {view === "qualifying" ? (
              <Panel title={selectedRace ? `Qualifying comparison · ${selectedRace.name}` : "Qualifying comparison"} tag="Session">
                {!round ? (
                  <EmptyState title="Select a Grand Prix" body="Qualifying comparison requires a specific round. Choose a Grand Prix in the filters above." />
                ) : roundQualifying.length === 0 ? (
                  <EmptyState title="No qualifying data" body="The provider returned no qualifying classification for this round." />
                ) : (
                  <div className="scroll-x">
                    <table className="data-table">
                      <caption className="px-4 pt-2">Qualifying phases for the selected drivers. Missing phases stay blank.</caption>
                      <thead>
                        <tr>
                          <th scope="col">Driver</th>
                          <th scope="col" className="text-right">Q1</th>
                          <th scope="col" className="text-right">Q2</th>
                          <th scope="col" className="text-right">Q3</th>
                          <th scope="col" className="text-right">Best</th>
                          <th scope="col" className="text-right">Gap to A</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[standing, compareStanding].filter(Boolean).map((profile, index) => {
                          if (!profile) return null;
                          const result = index === 0 ? qA : qB;
                          if (!result) {
                            return <tr key={profile.driver.id}><td className="text-ink">{profile.driver.fullName}</td><td colSpan={5} className="text-right text-dim">No qualifying result</td></tr>;
                          }
                          const best = bestQualifyingLap(result);
                          return (
                            <tr key={profile.driver.id}>
                              <td className="text-ink">{profile.driver.fullName}</td>
                              <td className="num text-right text-muted">{formatLapTime(result.q1Seconds)}</td>
                              <td className="num text-right text-muted">{formatLapTime(result.q2Seconds)}</td>
                              <td className="num text-right text-muted">{formatLapTime(result.q3Seconds)}</td>
                              <td className="num text-right text-ink">{formatLapTime(best)}</td>
                              <td className="num text-right text-muted">
                                {index === 0 || best === null || bestA === null ? "—" : `${best - bestA >= 0 ? "+" : ""}${(best - bestA).toFixed(3)} s`}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <DataSource>
                      <span>Pole: {roundQualifying.find((result) => result.position === 1)?.driver.fullName ?? "—"}</span>
                      <span>·</span>
                      <span>Best of Q1/Q2/Q3 per driver</span>
                    </DataSource>
                  </div>
                )}
              </Panel>
            ) : null}

            <Panel title="Race results" tag="Jolpica" bodyClassName="!p-0">
              {view === "qualifying" ? (
                <div className="p-5">
                  <p className="text-xs text-muted">Qualifying view is shown above. Switch to the race view to see classifications.</p>
                </div>
              ) : filteredA.length === 0 && filteredB.length === 0 ? (
                <div className="p-5"><EmptyState title="No results" body="The provider returned no race results for this filter." /></div>
              ) : !compareStanding ? (
                <div className="scroll-x">
                  <table className="data-table">
                    <caption className="px-4 pt-4">Race classifications. Grid position 0 is a pit-lane start and is shown as given.</caption>
                    <thead>
                      <tr>
                        <th scope="col" className="w-12">Rnd</th>
                        <th scope="col">Grand Prix</th>
                        <th scope="col" className="text-right">Grid</th>
                        <th scope="col" className="text-right">Finish</th>
                        <th scope="col" className="text-right">Gained</th>
                        <th scope="col" className="text-right">Points</th>
                        <th scope="col" className="text-right">Fastest lap</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredA.map((result) => {
                        const gained = positionsGained(result);
                        return (
                          <tr key={`${result.round}-${result.driver.id}`}>
                            <td className="num text-dim">{result.round ?? "—"}</td>
                            <td className="text-ink">{result.raceName ?? "—"}</td>
                            <td className="num text-right text-muted">{result.grid ?? "—"}</td>
                            <td className="num text-right text-ink">{result.position ?? result.positionText}</td>
                            <td className={cn("num text-right", gained === null ? "text-dim" : gained > 0 ? "text-green" : gained < 0 ? "text-redtext" : "text-muted")}>
                              {gained === null ? "—" : `${gained > 0 ? "+" : ""}${gained}`}
                            </td>
                            <td className="num text-right text-ink">{formatPoints(result.points)}</td>
                            <td className="num text-right text-muted">{formatLapTime(result.fastestLapTimeSeconds)}</td>
                            <td className="text-muted">{result.status}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
              <DataSource>
                <span>Source: Jolpica results</span>
                <span>·</span>
                <span>{standing.driver.fullName}{compareStanding ? ` vs ${compareStanding.driver.fullName}` : ""}</span>
                <span>·</span>
                <span>{round ? selectedRace?.name ?? `Round ${round}` : `Season ${season}`}</span>
              </DataSource>
            </Panel>
          </div>
        )}
      </>
    );
  } catch (error) {
    return (
      <>
        <PageHeader eyebrow="Performance analysis" title="Drivers" />
        <ErrorPanel title="Driver data could not be loaded" body={`${describeError(error)} Selected season: ${season}.`} />
      </>
    );
  }
}
