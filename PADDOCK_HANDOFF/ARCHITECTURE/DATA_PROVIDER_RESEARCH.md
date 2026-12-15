# PADDOCK — Data Provider Research

Verification date: **2026-12-11**
Method: live requests to provider APIs plus the official documentation pages listed below. Where a statement comes from documentation rather than an observed response, it is marked **[documented]**. Anything not confirmed is marked **[unverified]** and must be re-checked during `F1-000`.

> Providers change. This document is a snapshot, not a permanent guarantee. Re-verify endpoints, limits and terms before implementation and before any public launch.

---

## 1. Status legend

| Status | Meaning |
|---|---|
| **Verified** | Observed directly on 2026-12-11 with a successful response |
| **Documented** | Stated in official provider documentation, not independently load-tested |
| **Unverified** | Not confirmed; treat as unknown and test in `F1-000` |
| **Unavailable** | Confirmed not provided, or requires a paid tier |

## 2. Summary

| Provider | Role | Auth | Cost | Historical depth | Telemetry | Licence concern |
|---|---|---|---|---|---|---|
| Jolpica F1 | History, results, standings, laps, pit stops | None, custom User-Agent required | Free | Laps 1996+, pit stops 2011+, seasons long-run | No | **Non-commercial only** |
| OpenF1 | Session detail, laps, stints, pit, weather, car data | None for historical | Free 2023+; live is paid | 2023+ | Yes, coverage varies | Check repository licence before commercial use |
| FastF1 | Offline validation/research | None (local library) | Free library | Provider-dependent | Yes, offline | Not a runtime dependency |

**Product consequence:** PADDOCK's MVP is a historical and completed-session intelligence product. It cannot promise live timing on free infrastructure.

---

## 3. Jolpica F1 API

### 3.1 Identity

| Item | Value |
|---|---|
| Base URL | `https://api.jolpi.ca/ergast/f1/` |
| Compatibility | Ergast-compatible successor; Ergast itself is being deprecated |
| Documentation | `https://github.com/jolpica/jolpica-f1` and `/docs` |
| Data format | JSON only. XML is not supported **[documented]** |
| Authentication | None for public use **[documented]** |
| User-Agent | A custom, identifying User-Agent is **required** **[documented]** |
| Browser CORS | `access-control-allow-origin: *` **[verified]** |

Example of a compliant User-Agent: `PADDOCK/0.1.0 (+https://example.invalid)`.

### 3.2 Endpoint inventory (documented)

| Capability | Route |
|---|---|
| Seasons | `/ergast/f1/seasons/` |
| Circuits | `/ergast/f1/circuits/` |
| Constructors | `/ergast/f1/constructors/` |
| Drivers | `/ergast/f1/drivers/` |
| Races / calendar | `/ergast/f1/races/` |
| Results | `/ergast/f1/results/` |
| Qualifying | `/ergast/f1/qualifying/` |
| Sprint results | `/ergast/f1/sprint/` |
| Driver standings | `/ergast/f1/{season}/driverstandings/` |
| Constructor standings | `/ergast/f1/{season}/constructorstandings/` |
| Laps | `/ergast/f1/{season}/{round}/laps/` |
| Pit stops | `/ergast/f1/{season}/{round}/pitstops/` |
| Status | `/ergast/f1/status/` |

Filters include season, round, circuit, constructor, driver, grid, status, lap number and stop number. Standings require an explicit season **[documented]**.

### 3.3 Coverage

| Data | Coverage | Status |
|---|---|---|
| Seasons | Long historical run including pre-2000 | Documented; exact earliest season **[unverified]** |
| Race results | Historical, including 2025 and 2026 calendars | Verified calendars 2025 (24 rounds) and 2026 (23 rounds) |
| Driver standings | 2024 sample returned 24 classified drivers | Verified |
| Qualifying | Historical endpoint exists | Documented; earliest season **[unverified]** |
| Sprint results | Endpoint exists | Documented; season coverage **[unverified]** |
| Laps | **From 1996** | Documented |
| Pit stops | **From 2011** | Documented |
| Tyre compounds / stints | **Not provided** | Unavailable here; use OpenF1 for 2023+ |
| Telemetry | **Not provided** | Unavailable |
| Race control | **Not provided** | Unavailable |
| Circuit geometry | **Not provided** | Unavailable; needs a separate verified source |

### 3.4 Pagination

- `limit` default 30, **maximum 100**.
- `offset` for pagination.
- Responses expose `MRData.total`, so completeness is checkable.
- Prefer filtered queries over per-round loops. Example from the docs: request a driver's season results in one call rather than one call per round.

### 3.5 Rate limits (documented, verified constraints in docs)

| Mode | Burst | Sustained |
|---|---|---|
| Unauthenticated | **4 requests/second** | **500 requests/hour** |

- Exceeding limits returns `HTTP 429 Too Many Requests`.
- Honour `Retry-After` when present.
- Limits may **decrease** in future as token access is introduced.
- Token access is planned but not available **[documented]**.

### 3.6 Usage terms — important

- Free API is for **non-commercial use**.
- Data is licensed **CC BY-NC-SA 4.0**.
- Commercial use requires contacting the maintainers.
- Reselling, proxying, mirroring or repackaging the data for paid access is prohibited without a commercial licence.
- The project is volunteer-run and does not guarantee uptime or correctness.

Terms were last updated **2026-12-05**. This is a live product constraint for PADDOCK: a monetised version cannot rely on the free Jolpica tier.

### 3.7 Known compatibility differences from Ergast

- No XML.
- `positionText` uses `R`, not `N`, for retirements.
- `Time.time` always has three decimal places.
- 2023 sprint shootout is named `SprintShootout`; 2024+ sprint qualifying is `SprintQualifying` (Ergast reported `SecondPractice`).
- Standings require a season.
- Results statuses are ordered by count, not `statusId`.
- From 2025, retirements and accidents are both reported as `Retired`; the API cannot distinguish them.

### 3.8 Observed samples

| Request | Result |
|---|---|
| `GET /ergast/f1/2024/driverstandings.json?limit=1` | 200; `MRData.total = 24`; Verstappen 437 pts |
| `GET /ergast/f1/2024/drivers.json?limit=1` | 200; `total = 25` |
| `GET /ergast/f1/2025/races.json?limit=1` | 200; `total = 24` |
| `GET /ergast/f1/2026/races.json?limit=1` | 200; `total = 23` |
| CORS preflight-equivalent header check | `access-control-allow-origin: *` |

These samples prove availability, not completeness of every field. Field-level validation belongs in `F1-008`.

---

## 4. OpenF1 API

### 4.1 Identity

| Item | Value |
|---|---|
| Base URL | `https://api.openf1.org/v1/` |
| Documentation | `https://openf1.org/docs/` |
| Format | JSON and CSV |
| Authentication | None for historical data **[documented]** |
| Cost | Historical **2023 onwards free**; **real-time requires a paid subscription** **[documented]** |
| Browser CORS | `access-control-allow-origin: *` **[verified]** |
| Rate limit | **3 requests/second** **[verified via 429 response]** |
| Project status | Unofficial, not associated with Formula 1 companies **[documented]** |

### 4.2 Endpoint inventory

| Endpoint | Purpose | Coverage caveat |
|---|---|---|
| `/sessions` | Session metadata | Historical 2023+ |
| `/meetings` | Weekend metadata | Historical 2023+ |
| `/drivers` | Driver/team metadata per session | Includes team colour, acronym, headshot |
| `/laps` | Lap and sector timing | Best coverage of the free endpoints |
| `/intervals` | Gap to leader / car ahead | Race sessions; leader gap null |
| `/position` | Position changes over time | Session-dependent |
| `/car_data` | Speed, throttle, brake, gear, RPM, DRS | Sample rate ≈ 3.7 Hz **[documented]** |
| `/location` | Car x/y/z coordinates | Units/orientation **[unverified]** |
| `/pit` | Pit events and durations | `stop_duration` often null |
| `/stints` | Stint boundaries, compound, tyre age | Strong coverage from 2023 |
| `/weather` | Air/track temp, humidity, pressure, wind, rain | Session-dependent |
| `/race_control` | Flags, safety car, messages | Session-dependent |
| `/overtakes` | Overtake events | **Race sessions only; may be incomplete** **[documented]** |
| `/session_result` | Final classification | Session-dependent |
| `/starting_grid` | Grid positions | Not present for every session (404 observed) |
| `/team_radio` | Radio recording URLs | Not planned for MVP |
| `/championship_drivers` | Championship standings snapshot | **Beta**; race sessions only |
| `/championship_teams` | Team standings snapshot | **Beta**; race sessions only |

### 4.3 Query behaviour

- Filters are query parameters, including comparison operators (e.g. `speed>=315`, `interval<0.005`).
- `session_key`, `meeting_key` and `driver_number` are the primary selectors.
- `latest` is supported for the current session/meeting **[documented]**.
- An empty result returns **HTTP 404** with `{"detail":"No results found."}` **[verified]**. This is a no-data signal, not a transport error.
- Time-based filtering is documented; exact syntax should be confirmed in `F1-000`.
- CSV output is documented; MVP should use JSON and validate it.

### 4.4 Verified field shapes

Session:

```json
{
  "session_key": 9159,
  "session_type": "Practice",
  "session_name": "Practice 2",
  "date_start": "2023-09-15T13:00:00+00:00",
  "date_end": "2023-09-15T14:00:00+00:00",
  "meeting_key": 1219,
  "circuit_key": 61,
  "circuit_short_name": "Singapore",
  "country_code": "SGP",
  "country_name": "Singapore",
  "location": "Marina Bay",
  "gmt_offset": "08:00:00",
  "year": 2023,
  "is_cancelled": false
}
```

Driver:

```json
{
  "driver_number": 55,
  "broadcast_name": "C SAINZ",
  "full_name": "Carlos SAINZ",
  "name_acronym": "SAI",
  "team_name": "Ferrari",
  "team_colour": "F91536",
  "country_code": "ESP"
}
```

Lap (trimmed):

```json
{
  "lap_number": 8,
  "date_start": "2023-09-16T13:59:07.606000+00:00",
  "lap_duration": 91.743,
  "duration_sector_1": 26.966,
  "duration_sector_2": 38.657,
  "duration_sector_3": 26.12,
  "i1_speed": 307,
  "i2_speed": 277,
  "st_speed": 298,
  "is_pit_out_lap": false,
  "segments_sector_1": [2049, 2049, 2049, 2051, 2049, 2051, 2049, 2049]
}
```

Stint:

```json
{ "stint_number": 2, "lap_start": 8, "lap_end": 10, "compound": "SOFT", "tyre_age_at_start": 0 }
```

Pit:

```json
{ "date": "2023-09-15T13:30:14.464000+00:00", "lap_number": 11,
  "stop_duration": null, "lane_duration": 25.7, "pit_duration": 25.7 }
```

Intervals:

```json
{ "gap_to_leader": 41.019, "interval": 0.003 }
```

- `gap_to_leader` is `null` for the leader and may be `"+1 LAP"`.
- `interval` means gap to the car ahead.
- Continuous-scale consumers must normalize both cases.

Weather:

```json
{ "air_temperature": 29.8, "track_temperature": 37.2, "humidity": 72.0,
  "pressure": 1010.0, "rainfall": 0, "wind_speed": 1.3, "wind_direction": 179 }
```

### 4.5 Coverage and quality notes

- Historical depth begins in **2023**. There is no 2022 or earlier data here.
- Session coverage is uneven. Practice sessions may lack intervals, grids, race control or complete car data.
- `stop_duration` is frequently `null`; do not substitute `pit_duration` without relabelling it.
- In a 2026 Yas Marina sample, `car_data.drs` was `null` for every returned sample. DRS availability must be checked per session and displayed as unavailable when absent.
- `segments_sector_*` are provider status codes. Their mapping is not part of the public field documentation reviewed; do not interpret them in the UI before decoding is verified.
- Overtakes may include position changes from pit stops or penalties, not only on-track passes.
- `championship_drivers` / `championship_teams` are labelled beta.
- No rate-limit headers were identified; assume the limit is enforced by IP.
- Data licensing for redistribution/commercial use is **[unverified]**. Check the project repository licence before any commercial launch.

### 4.6 Observed request results

| Request | Result |
|---|---|
| `sessions?session_key=9159` | 200, Singapore 2023 Practice 2 |
| `drivers?session_key=9159&driver_number=55` | 200, Sainz / Ferrari / colour `F91536` |
| `laps?session_key=9159&driver_number=55` | 200, 26 lap records |
| `stints?session_key=9159&driver_number=55` | 200, 4 stints |
| `pit?session_key=9159&driver_number=55` | 200, 4 pit events; null stop durations |
| `weather?session_key=9159` | 200, 1-minute samples |
| `position?session_key=9159&driver_number=55` | 200 |
| `session_result?session_key=9159&driver_number=55` | 200 |
| `intervals?session_key=9159...` | 404 "No results found" (practice) |
| `starting_grid?session_key=9159...` | 404 "No results found" |
| `race_control?session_key=9159&limit=2` | 429 "Max 3 requests/second" |

---

## 5. FastF1

| Item | Value |
|---|---|
| Role | Optional offline research, validation and fixture generation |
| Runtime dependency | **No** |
| Version observed in docs | 3.10.0 |
| Language | Python; Pandas DataFrames |
| Documentation | `https://docs.fastf1.dev/` |
| Integration | Includes support for the Jolpica/Ergast-compatible API |
| Caching | Requires a local cache directory; not suitable for request-time serverless use |

FastF1 exposes speed, RPM, gear, throttle, brake and DRS. It does **not** expose ERS deployment, battery state or a boost flag. Do not infer those from other channels.

Use FastF1 to:

- sanity-check lap and telemetry calculations;
- inspect channel availability for a session;
- generate sanitised fixtures for tests.

Do not:

- ship it as a serverless runtime dependency;
- read its cache at request time;
- redistribute raw F1 data without checking terms.

---

## 6. Module coverage matrix

| Module | Jolpica | OpenF1 | Feasible in MVP? |
|---|---|---|---|
| Overview | Calendar, standings, results | Session metadata | Yes |
| Drivers | Career/season results, qualifying | Lap pace 2023+ | Yes; detail depth depends on season |
| Constructors | Standings, results | Driver/team metadata | Yes |
| Race Sessions | Results, qualifying, sprint, laps, pits | Session list, results, laps | Yes |
| Telemetry | — | `car_data` / `location`, session-dependent | Yes for supported 2023+ sessions only |
| Strategy | Pit stops 2011+, laps 1996+ | Stints, compounds, pit events 2023+ | Yes; compounds only 2023+ via OpenF1 |
| Simulator | Optional observed baseline | Laps/stints for baseline | Yes, as a deterministic model with assumptions |
| Circuits | Names, locations, history | Circuit short name/key | Partial; **no geometry** |
| Reports | Composed | Composed | Yes |

## 7. Gaps and fallbacks

| Gap | Impact | Fallback / decision |
|---|---|---|
| No free live timing | No real-time race view | Historical/completed sessions only; do not advertise live |
| OpenF1 starts 2023 | Telemetry/strategy detail limited to recent seasons | Use Jolpica results for older seasons; hide unavailable modules |
| No circuit geometry | Circuits module cannot draw real tracks | Ship profile/history only, or integrate a separately verified geometry source later |
| Jolpica has no compounds/stints | Strategy limited pre-2023 | Show pit stops and laps; mark compound analysis unavailable |
| Jolpica non-commercial licence | Monetisation blocked | Document; seek licence or alternative before paid launch |
| Uneven OpenF1 session coverage | Some sessions lack telemetry/intervals | Per-domain coverage indicators; never fill gaps |
| Provider status semantics differ | Inconsistent retirement labelling | Preserve provider status text; do not over-normalise |

## 8. Open questions for F1-000

1. Is the OpenF1 `location` coordinate system documented, and in what units?
2. What is the exact earliest season for Jolpica qualifying and sprint results?
3. Are there rate-limit headers on OpenF1 responses, or only IP enforcement?
4. Does OpenF1 historical data include all 2026 sessions at the time of implementation?
5. What licence governs OpenF1 data redistribution and commercial use?
6. Is there a verified, licensed source for circuit geometry that fits the free-tier constraint?
7. Do Jolpica results remain complete for the current season immediately after a race?
8. What are the current Vercel free-tier limits for function duration and bandwidth?

## 9. References

- OpenF1 documentation: <https://openf1.org/docs/>
- OpenF1 API base: <https://api.openf1.org/v1/>
- Jolpica repository: <https://github.com/jolpica/jolpica-f1>
- Jolpica documentation: <https://github.com/jolpica/jolpica-f1/tree/main/docs>
- Jolpica terms: <https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md>
- Jolpica rate limits: <https://github.com/jolpica/jolpica-f1/blob/main/docs/rate_limits.md>
- FastF1 documentation: <https://docs.fastf1.dev/>
- Ergast API historical reference: <https://ergast.com/mrd/>
