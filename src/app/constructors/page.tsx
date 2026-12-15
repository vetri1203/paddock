import Link from "next/link";
import { Badge, DataSource, EmptyState, ErrorPanel, FieldLabel, PageHeader, Panel, PickerBar, StatCard } from "@/components/ui";
import { ComparisonLines } from "@/components/charts/comparison-lines";
import { SEASONS, parseRound, parseSeason, parseText } from "@/lib/params";
import { describeError, getConstructorContext } from "@/services/f1";
import { getConstructorResults, getRaces } from "@/providers/jolpica";
import { formatPoints, cn } from "@/lib/format";
import type { RaceResult } from "@/domain/types";

export const dynamic = "force-dynamic";

function stats(results: RaceResult[]) {
  const finished = results.filter((result) => result.position !== null);
  return {
    wins: results.filter((result) => result.position === 1).length,
    podiums: results.filter((result) => result.position !== null && result.position <= 3).length,
    rounds: new Set(results.map((result) => result.round)).size,
    points: results.reduce((sum, result) => sum + result.points, 0),
    best: finished.length ? Math.min(...finished.map((result) => result.position ?? 99)) : null
  };
}

function progression(results: RaceResult[]) {
  const byRound = new Map<number, number>();
  for (const result of results) {
    if (result.round !== null) byRound.set(result.round, (byRound.get(result.round) ?? 0) + result.points);
  }
  let total = 0;
  return [...byRound.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([round, points]) => {
      total += points;
      return { label: `R${round}`, value: Number(total.toFixed(2)) };
    });
}

function contributions(results: RaceResult[]) {
  const map = new Map<string, { name: string; code: string; points: number; finishes: number }>();
  for (const result of results) {
    const key = result.driver.id;
    const entry = map.get(key) ?? { name: result.driver.fullName, code: result.driver.code ?? "—", points: 0, finishes: 0 };
    entry.points += result.points;
    entry.finishes += result.position === null ? 0 : 1;
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => b.points - a.points);
}

export default async function ConstructorsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const season = parseSeason(params.season);
  const constructorId = parseText(params.team);
  const compareId = parseText(params.team2);
  const round = parseRound(params.round);

  try {
    const [data, races] = await Promise.all([getConstructorContext(season, constructorId), getRaces(season)]);
    const selected = data.selected;
    const compare = compareId && compareId !== selected?.constructor.id
      ? data.standings.find((standing) => standing.constructor.id === compareId) ?? null
      : null;
    const compareResults = compare ? await getConstructorResults(season, compare.constructor.id) : [];

    const resultsA = data.results;
    const resultsB = compareResults;
    const statsA = stats(resultsA);
    const statsB = stats(resultsB);
    const progressionA = progression(round ? resultsA.filter((result) => (result.round ?? 0) <= round) : resultsA);
    const progressionB = progression(round ? resultsB.filter((result) => (result.round ?? 0) <= round) : resultsB);
    const contributionA = contributions(resultsA);
    const contributionB = contributions(resultsB);

    const roundsA = new Map<number, { points: number; raceName: string; positions: number[]; pointsByDriver: Map<string, number> }>();
    for (const result of resultsA) {
      if (result.round === null) continue;
      const entry = roundsA.get(result.round) ?? { points: 0, raceName: result.raceName ?? `Round ${result.round}`, positions: [] as number[], pointsByDriver: new Map<string, number>() };
      entry.points += result.points;
      if (result.position !== null) entry.positions.push(result.position);
      entry.pointsByDriver.set(result.driver.code ?? result.driver.lastName, result.points);
      roundsA.set(result.round, entry);
    }
    const roundsB = new Map<number, { points: number }>();
    for (const result of resultsB) {
      if (result.round === null) continue;
      const entry = roundsB.get(result.round) ?? { points: 0 };
      entry.points += result.points;
      roundsB.set(result.round, entry);
    }
    const sharedRounds = [...roundsA.keys()].filter((roundNumber) => roundsB.has(roundNumber));
    const ahead = sharedRounds.filter((roundNumber) => (roundsA.get(roundNumber)?.points ?? 0) > (roundsB.get(roundNumber)?.points ?? 0)).length;
    const behind = sharedRounds.filter((roundNumber) => (roundsA.get(roundNumber)?.points ?? 0) < (roundsB.get(roundNumber)?.points ?? 0)).length;

    const filteredA = round ? resultsA.filter((result) => result.round === round) : resultsA;
    const filteredB = round ? resultsB.filter((result) => result.round === round) : resultsB;
    const selectedRace = round ? races.find((race) => race.round === round) ?? null : null;
    const totalA = statsA.points;
    const totalB = statsB.points;

    const query = (overrides: Record<string, string | number | undefined>) => {
      const next = new URLSearchParams();
      next.set("season", String(season));
      if (selected) next.set("team", selected.constructor.id);
      if (compare) next.set("team2", compare.constructor.id);
      if (round) next.set("round", String(round));
      for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      return `/constructors?${next.toString()}`;
    };

    return (
      <>
        <PageHeader
          eyebrow={`Team analysis / ${season}`}
          title="Constructors"
          subtitle="Compare two constructors across the season or a selected Grand Prix: points progression, driver contribution, race results and head-to-head scoring."
          actions={<Link href={`/drivers?season=${season}`} className="btn">Driver comparison</Link>}
        />

        <PickerBar label="Constructor comparison filters">
          <FieldLabel label="Season">
            <select name="season" defaultValue={season} className="field min-w-24">
              {SEASONS.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Constructor A" className="min-w-52">
            <select name="team" defaultValue={selected?.constructor.id ?? ""} className="field w-full">
              {data.standings.map((standing) => (
                <option key={standing.constructor.id} value={standing.constructor.id}>{standing.constructor.name}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Constructor B" className="min-w-52">
            <select name="team2" defaultValue={compare?.constructor.id ?? ""} className="field w-full">
              <option value="">No comparison</option>
              {data.standings
                .filter((standing) => standing.constructor.id !== selected?.constructor.id)
                .map((standing) => (
                  <option key={standing.constructor.id} value={standing.constructor.id}>{standing.constructor.name}</option>
                ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Grand Prix" className="min-w-64">
            <select name="round" defaultValue={round ?? ""} className="field w-full">
              <option value="">All season</option>
              {races.map((race) => (
                <option key={race.round} value={race.round}>R{race.round} · {race.name}</option>
              ))}
            </select>
          </FieldLabel>
        </PickerBar>

        {!selected ? (
          <div className="mt-4">
            <Panel title="Constructor selection"><EmptyState title="No constructors returned" body="Jolpica returned no constructor standings for this season." /></Panel>
          </div>
        ) : (
          <div className="mt-4 grid gap-4">
            <div className="grid gap-3 lg:grid-cols-2">
              {[selected, compare].filter(Boolean).map((team, index) => {
                if (!team) return null;
                const teamStats = index === 0 ? statsA : statsB;
                return (
                  <div key={team.constructor.id} className="panel panel-pad">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={cn("grid h-11 w-11 place-items-center rounded-xl border font-heading text-base font-bold", index === 0 ? "border-cyan/40 bg-cyan/10 text-cyan" : "border-amber/40 bg-amber/10 text-amber")}>
                          {team.constructor.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-heading text-lg font-bold text-ink">{team.constructor.name}</h2>
                            <Badge tone={index === 0 ? "cyan" : "amber"}>Team {index === 0 ? "A" : "B"}</Badge>
                          </div>
                          <div className="mt-1 text-[10px] text-muted">P{team.position ?? "—"} · {team.constructor.nationality ?? "Nationality unavailable"}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="label">Points</div>
                        <div className="num text-xl text-ink">{formatPoints(team.points)}</div>
                        <div className="mt-0.5 text-[9px] text-dim">{teamStats.podiums} podiums</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Team A points" value={formatPoints(selected.points)} note={`${statsA.wins} wins · ${statsA.rounds} rounds`} accent="cyan" />
              <StatCard label="Team B points" value={compare ? formatPoints(compare.points) : "—"} note={compare ? `${statsB.wins} wins · ${statsB.rounds} rounds` : "Select a second constructor"} accent="amber" />
              <StatCard label="Round scoring" value={compare ? `${ahead}–${behind}` : "—"} note={`${sharedRounds.length} shared rounds · ties excluded`} />
              <StatCard label="Points gap" value={compare ? `${formatPoints(totalA - totalB)} pts` : "—"} note={compare ? `${selected.constructor.name} minus ${compare.constructor.name}` : "No comparison selected"} />
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,1fr)]">
              <Panel title={compare ? "Points progression — both teams" : "Points progression"} tag="Derived">
                {compare ? (
                  <ComparisonLines
                    title="Constructor points"
                    unit="pts"
                    series={[
                      { name: selected.constructor.name, color: "#42b8d5", points: progressionA },
                      { name: compare.constructor.name, color: "#f2b84b", points: progressionB }
                    ]}
                  />
                ) : (
                  <ComparisonLines title="Constructor points" unit="pts" series={[{ name: selected.constructor.name, color: "#42b8d5", points: progressionA }]} />
                )}
                <p className="mt-3 border-t border-border pt-3 text-[10px] leading-relaxed text-dim">
                  Cumulative points from available race results. Sprint points may be missing; the official standings total above remains authoritative.
                </p>
              </Panel>

              <Panel title="Driver contribution" tag="Results">
                <div className="grid gap-4">
                  {[{ name: selected.constructor.name, lines: contributionA, color: "bg-cyan" }, ...(compare ? [{ name: compare.constructor.name, lines: contributionB, color: "bg-amber" }] : [])].map((team) => (
                    <div key={team.name}>
                      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-dim">{team.name}</div>
                      <div className="grid gap-2">
                        {team.lines.map((line) => (
                          <div key={line.name}>
                            <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
                              <span className="text-ink">{line.name}</span>
                              <span className="num text-muted">{formatPoints(line.points)} pts</span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-raised">
                              <div className={cn("h-full rounded-full", team.color)} style={{ width: `${(line.points / Math.max(1, team.lines[0]?.points ?? 1)) * 100}%` }} />
                            </div>
                          </div>
                        ))}
                        {team.lines.length === 0 ? <div className="text-[10px] text-muted">No driver results.</div> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>

            {round ? (
              <Panel title={`Selected round · ${selectedRace?.name ?? `Round ${round}`}`} tag="Head-to-head">
                <div className="grid gap-3 sm:grid-cols-2">
                  {[{ team: selected, results: filteredA, color: "text-cyan" }, ...(compare ? [{ team: compare, results: filteredB, color: "text-amber" }] : [])].map((entry) => (
                    <div key={entry.team.constructor.id} className="rounded-lg border border-border bg-[#101a23] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-heading text-sm text-ink">{entry.team.constructor.name}</span>
                        <span className={cn("num text-[10px]", entry.color)}>{formatPoints(entry.results.reduce((sum, result) => sum + result.points, 0))} pts</span>
                      </div>
                      <div className="mt-2 grid gap-1 text-[10px]">
                        {entry.results.length === 0 ? <span className="text-dim">No result</span> : entry.results.map((result) => (
                          <div key={result.driver.id} className="flex items-center justify-between gap-2">
                            <span className="text-muted">{result.driver.fullName}</span>
                            <span className="num text-ink">P{result.position ?? result.positionText} · {formatPoints(result.points)} pts</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <Link href={query({ round: undefined })} className="chip">Clear Grand Prix</Link>
                </div>
              </Panel>
            ) : null}

            <Panel title="Season results" tag="Jolpica" bodyClassName="!p-0">
              {roundsA.size === 0 ? (
                <div className="p-5"><EmptyState title="No team results" body="The provider returned no constructor race results for this season." /></div>
              ) : (
                <div className="scroll-x">
                  <table className="data-table">
                    <caption className="px-4 pt-4">
                      Combined team points per round{compare ? " with the comparison team" : ""}. {round ? "Filtered to the selected Grand Prix." : ""}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col" className="w-14">Round</th>
                        <th scope="col">Grand Prix</th>
                        <th scope="col">Team A drivers</th>
                        <th scope="col" className="text-right">A pts</th>
                        {compare ? <th scope="col" className="text-right">B pts</th> : null}
                        {compare ? <th scope="col">Round winner</th> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {[...roundsA.entries()]
                        .filter(([roundNumber]) => !round || roundNumber === round)
                        .sort((a, b) => a[0] - b[0])
                        .map(([roundNumber, entry]) => {
                          const bPoints = roundsB.get(roundNumber)?.points ?? null;
                          const winner = bPoints === null ? "—" : entry.points > bPoints ? selected.constructor.name : entry.points < bPoints ? compare?.constructor.name ?? "B" : "Tie";
                          return (
                            <tr key={roundNumber}>
                              <td className="num text-dim">{roundNumber}</td>
                              <td className="text-ink">{entry.raceName}</td>
                              <td className="font-mono text-[10px] text-muted">{[...entry.pointsByDriver.keys()].join(" / ")}</td>
                              <td className="num text-right text-ink">{formatPoints(entry.points)}</td>
                              {compare ? <td className="num text-right text-muted">{bPoints === null ? "—" : formatPoints(bPoints)}</td> : null}
                              {compare ? <td className={cn("text-[10px] font-bold uppercase", winner === selected.constructor.name ? "text-cyan" : winner === compare.constructor.name ? "text-amber" : "text-dim")}>{winner}</td> : null}
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
              <DataSource>
                <span>Source: Jolpica constructor results</span>
                <span>·</span>
                <span>{round ? selectedRace?.name ?? `Round ${round}` : `Season ${season}`}</span>
                <span>·</span>
                <span>Standings total is authoritative</span>
              </DataSource>
            </Panel>
          </div>
        )}
      </>
    );
  } catch (error) {
    return (
      <>
        <PageHeader eyebrow="Team analysis" title="Constructors" />
        <ErrorPanel title="Constructor data could not be loaded" body={`${describeError(error)} Selected season: ${season}.`} />
      </>
    );
  }
}
