# APEXON | Data Dictionary & Provenance

| Domain | Required fields | Notes |
|---|---|---|
| Season | year, rounds | Season identifier |
| Meeting | meetingId, seasonYear, round, name, circuitId, country, date | One race weekend |
| Session | sessionKey/internalId, meetingId, name, dateStart, dateEnd, status, providerCoverage | Practice, qualifying, sprint, race |
| Driver | driverId, code, fullName, number, teamId | IDs must not depend on display names |
| Constructor | constructorId, name, nationality | Historical team naming may vary |
| Lap | sessionId, driverId, lapNumber, lapDuration, sector1/2/3, isPersonalBest | Missing sectors remain null |
| TelemetrySample | sessionId, driverId, timestamp, distance, speedKph, throttlePct, brake, gear, rpm, drs | Fields optional by provider/session |
| Stint | sessionId, driverId, stintNumber, compound, lapStart, lapEnd, tyreAgeAtStart | Compound may be unknown |
| PitStop | sessionId, driverId, lap, stopDurationSeconds | Validate units |
| WeatherSample | sessionId, timestamp, airTempC, trackTempC, humidityPct, pressure, windSpeed, rainfall | Preserve provider units after normalisation |
| RaceResult | seasonYear, round, driverId, constructorId, position, points, status | Historical results |
| SimulationScenario | scenarioId, modelVersion, inputs, assumptions, baselineRef | Reproducible configuration |
| SimulationResult | scenarioId, totalTime, pitCount, lapTimes, deltas, uncertainty, limitations | Label as simulated |

## Provenance metadata
Each normalised record should carry a provenance object where practical:
- provider
- providerRecordId
- fetchedAt
- sourceTimestamp
- coverage: complete | partial | unavailable | unknown
- valueKind: observed | derived | estimated | simulated

## Unit conventions
- Speed: km/h
- Time: seconds internally, formatted as mm:ss.sss
- Distance: metres internally
- Temperature: Celsius
- Throttle: percent 0-100
- Brake: preserve source semantics and normalise only after confirming provider definition
- Dates: ISO 8601 UTC internally; render in user locale
