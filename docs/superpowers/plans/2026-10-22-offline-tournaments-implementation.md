# Offline Tournaments Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend the verified offline draw with resumable round-robin and knockout championships whose players receive a newly drawn team for every match.

**Architecture:** A pure tournament engine owns schedules, brackets, results and derived standings, while a tournament repository validates persistence and JSON backups. The existing wheel reveals two predetermined, distinct teams per match; UI code orchestrates setup, match play, score correction, standings, brackets and history without adding network or build dependencies.

**Tech Stack:** Existing HTML/CSS/vanilla JavaScript/SVG application, Node.js built-in tests, `localStorage`, Blob/File browser APIs for offline JSON backup.

**Spec:** `docs/superpowers/specs/2026-10-22-sorteio-times-fifa-offline-design.md`

## Global Constraints

- Complete `docs/superpowers/plans/2026-10-22-offline-team-draw-implementation.md` first.
- Preserve direct `file://` operation and zero external runtime requests.
- A championship participant is always a player; a team assignment belongs to one match only.
- Draw different teams for opponents in the same match; allow either team to reappear in later matches.
- Support round-robin single round and home/away, plus single-match knockout.
- Victory, draw and defeat points are configurable integers.
- Persist and back up data only on the local device.
- Keep all controls keyboard-accessible and usable at 320 px.

## Review Focus

- Odd participant counts must create exactly one bye per round and every pair must still meet the required number of times; Task 1 pins this behavior.
- Negative or unusually large but safe-integer point weights must calculate deterministically without corrupting order; Task 2 pins this behavior.
- Correcting an old score must rebuild all standings and head-to-head data from match results rather than applying a fragile delta; Task 2 pins this behavior.
- Reopening a match after its teams were drawn must show the saved assignments instead of silently rerolling them; Task 5 pins this behavior.
- Invalid, oversized, or incompatible imported JSON must leave the current championship untouched; Task 4 pins this behavior.

---

## File Map

- `js/tournament-engine.js`: schedules, brackets, match transitions, standings and summaries.
- `js/tournament-storage.js`: championship validation, CRUD, import and export payloads.
- `js/app.js`: championship navigation, form orchestration and wheel/match integration.
- `index.html`: setup, match, standings, bracket, history and backup regions.
- `styles.css`: tournament cards, tables, bracket phases, score entry and mobile navigation.
- `tests/round-robin.test.js`: schedules, results and standings.
- `tests/knockout.test.js`: bracket sizing, byes, penalties and champion.
- `tests/tournament-storage.test.js`: persistence and import/export validation.
- `tests/tournament-flow.test.js`: per-match assignment and transition rules.
- `tests/manual-tournament-acceptance.md`: end-to-end desktop/mobile checks.

### Task 1: Round-robin schedule generation

**Files:**
- Create: `js/tournament-engine.js`
- Create: `tests/round-robin.test.js`

**Interfaces:**
- Consumes: stable player records `{id, name}` from the existing application.
- Produces: `createRoundRobin({players, legs})` returning `{rounds, matches}`. Each `Match` has `{id, phase, round, homePlayerId, awayPlayerId, homeTeamId, awayTeamId, homeScore, awayScore, penaltyWinnerId, status, updatedAt}`. Also produces `validatePointRules({win, draw, loss})`.

- [ ] **Step 1: Write failing scheduler tests**

For 2, 3, 4 and 5 players, assert every unordered pair occurs once for `legs: 1`; twice with reversed home/away for `legs: 2`; each player appears at most once per round; odd counts receive exactly one bye per round; IDs are stable and unique; point rules accept any safe integers and reject decimals, `NaN` and unsafe integers.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tests/round-robin.test.js`
Expected: FAIL because the engine is missing.

- [ ] **Step 3: Implement circle-method scheduling**

Use a sentinel bye for odd counts, rotate all positions except the first, omit sentinel matches, and create the second leg by swapping home/away while continuing round numbers.

- [ ] **Step 4: Run tests**

Run: `node --test tests/round-robin.test.js && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add js/tournament-engine.js tests/round-robin.test.js
git commit -m "feat: generate round-robin championships"
```

### Task 2: Results, configurable points and standings

**Files:**
- Modify: `js/tournament-engine.js`
- Modify: `tests/round-robin.test.js`

**Interfaces:**
- Consumes: matches from Task 1.
- Produces: `recordLeagueResult(matches, matchId, {homeScore, awayScore, homeTeamId, awayTeamId, updatedAt})`, `clearMatchResult(matches, matchId)`, and `calculateStandings({players, matches, pointRules})` returning rows `{playerId, played, wins, draws, losses, goalsFor, goalsAgainst, goalDifference, points, position}`.

- [ ] **Step 1: Write failing standings and correction tests**

Assert default 3/1/0 scoring; custom positive, zero and negative weights; ignored pending matches; goals and outcomes; ordering by points, wins, goal difference, goals for, two-player head-to-head, then locale-aware name; and full recalculation after replacing or clearing an earlier result.

- [ ] **Step 2: Run the focused tests and verify failure**

Run: `node --test --test-name-pattern="standings|correction|weights" tests/round-robin.test.js`
Expected: FAIL on missing result APIs.

- [ ] **Step 3: Implement immutable result updates and standings rebuild**

Reject negative or non-integer scores and identical team IDs. Derive every table field from completed matches on each call; do not maintain incremental counters.

- [ ] **Step 4: Run tests**

Run: `node --test tests/round-robin.test.js && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add js/tournament-engine.js tests/round-robin.test.js
git commit -m "feat: calculate configurable league standings"
```

### Task 3: Knockout bracket engine

**Files:**
- Modify: `js/tournament-engine.js`
- Create: `tests/knockout.test.js`

**Interfaces:**
- Consumes: player records and completed-match model from Tasks 1–2.
- Produces: `createKnockout({players, rng})`, `recordKnockoutResult(bracket, matchId, result)`, `getAvailableKnockoutMatches(bracket)`, and `getChampion(bracket)`.

- [ ] **Step 1: Write failing bracket tests**

Cover 2, 3, 4, 5 and 8 players; seeded slots from deterministic injected RNG; minimum required byes; no player duplicated in a phase; automatic bye advancement; future matches blocked until both players exist; draw requiring `penaltyWinnerId`; penalty winner validity; next-round propagation; score correction propagation; and final champion.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tests/knockout.test.js`
Expected: FAIL on missing bracket APIs.

- [ ] **Step 3: Implement explicit phase and slot transitions**

Build to the next power of two, represent byes as empty initial slots, store source match IDs for later slots, and rebuild downstream participants/results when an earlier result changes.

- [ ] **Step 4: Run tests**

Run: `node --test tests/knockout.test.js && npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add js/tournament-engine.js tests/knockout.test.js
git commit -m "feat: add single-match knockout brackets"
```

### Task 4: Championship repository and offline JSON backup

**Files:**
- Create: `js/tournament-storage.js`
- Create: `tests/tournament-storage.test.js`
- Modify: `index.html`

**Interfaces:**
- Consumes: tournament structures from Tasks 1–3 and safe storage pattern from the quick-draw plan.
- Produces: `createTournamentRepository(storage, teamIds)` with `list()`, `get(id)`, `save(tournament)`, `remove(id)`, `exportPayload(id)`, and `importPayload(jsonText)`. Import returns `{ok, tournament?, error?}` and persists only after complete validation. Store under `fifa-offline:tournaments:v1`.

- [ ] **Step 1: Write failing repository tests**

Assert CRUD isolation between tournaments; malformed storage fallback; round-trip export/import; unknown schema version; missing players/matches; duplicate IDs; invalid team references; payload larger than 2 MB; invalid score/status combinations; and no mutation of stored data after any failed import.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tests/tournament-storage.test.js`
Expected: FAIL because the repository is missing.

- [ ] **Step 3: Implement validation-before-write repository**

Use schema version `1`, cap imported text at 2,000,000 UTF-16 code units, deep-clone boundaries, and return stable errors `IMPORT_SIZE`, `IMPORT_JSON`, `IMPORT_VERSION`, `IMPORT_SCHEMA`, and `STORAGE_UNAVAILABLE`.

- [ ] **Step 4: Add local file input and export controls**

Add an `accept="application/json,.json"` input and export button. Export with a Blob URL and revoke it after the download; never read more than one chosen file or send its contents anywhere.

- [ ] **Step 5: Run tests**

Run: `node --test tests/tournament-storage.test.js && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add js/tournament-storage.js tests/tournament-storage.test.js index.html
git commit -m "feat: persist and back up championships offline"
```

### Task 5: Per-match team draw and match state transitions

**Files:**
- Modify: `js/tournament-engine.js`
- Create: `tests/tournament-flow.test.js`
- Modify: `js/app.js`

**Interfaces:**
- Consumes: `getEligibleTeams` and `shuffle` from the quick-draw engine, wheel controller, tournament match model and repository.
- Produces: `assignTeamsToMatch(match, eligibleTeams, rng)` and `canRerollMatch(match)`. Assignment accepts `pending` or result-free `ready` matches and returns a new match in `ready` state with distinct `homeTeamId` and `awayTeamId`; saved results move it to `completed`.

- [ ] **Step 1: Write failing match-flow tests**

Assert fewer than two eligible teams fails; injected RNG chooses deterministic distinct teams; later matches may reuse prior teams; reopening `ready` or `completed` matches preserves assignments; reroll is allowed only while `ready` and before a score exists; saving a score requires both assignments.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tests/tournament-flow.test.js`
Expected: FAIL on missing assignment APIs.

- [ ] **Step 3: Implement match assignment transitions**

Use error codes `MATCH_TEAMS_INSUFFICIENT`, `MATCH_ASSIGNMENTS_MISSING`, and `MATCH_RESULT_LOCKED`. Do not remove selected teams from a tournament-wide pool; uniqueness applies only to the two assignments in one match. Reassign a `ready` match only after an explicit reroll action.

- [ ] **Step 4: Integrate the existing wheel**

Opening a pending match computes and saves both assignments before animation. Reveal home then away; skip preserves saved IDs. Reopening reads saved IDs and shows “Times já sorteados” without rerolling.

- [ ] **Step 5: Run tests**

Run: `node --test tests/tournament-flow.test.js && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add js/tournament-engine.js tests/tournament-flow.test.js js/app.js
git commit -m "feat: draw new teams for every championship match"
```

### Task 6: Championship setup and points-table interface

**Files:**
- Modify: `index.html`
- Modify: `styles.css`
- Modify: `js/app.js`
- Modify: `tests/offline.test.js`

**Interfaces:**
- Consumes: round-robin APIs, repository, selected team pool and wheel match flow.
- Produces: championship creation/list/resume UI, single/home-away choice, integer point-rule controls, round navigation, score entry, correction and derived standings table.

- [ ] **Step 1: Extend static smoke tests**

Assert labelled championship setup, format controls, point inputs, match list, score form, standings table and confirmation dialog exist; assert all new scripts are local and present.

- [ ] **Step 2: Run smoke tests and verify failure**

Run: `node --test tests/offline.test.js`
Expected: FAIL on missing championship regions.

- [ ] **Step 3: Implement create/list/resume flow**

Reuse current players and selected teams by default, allow participant toggles, validate before creation, persist immediately, and lock participants/format/rules after the first completed result.

Add list actions to resume, export and delete a championship. Deletion must use the application's labelled confirmation dialog and remove only the chosen championship.

- [ ] **Step 4: Implement match and standings rendering**

Group matches by round, show pending/ready/completed status, open the wheel or saved assignments as appropriate, validate scores, support correction, and render the complete table with an explanatory tiebreak-order caption.

- [ ] **Step 5: Run tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add index.html styles.css js/app.js tests/offline.test.js
git commit -m "feat: add points championship interface"
```

### Task 7: Knockout, history and tournament summary interface

**Files:**
- Modify: `index.html`
- Modify: `styles.css`
- Modify: `js/app.js`

**Interfaces:**
- Consumes: knockout APIs, match flow and repository.
- Produces: phase-by-phase knockout view, penalty winner input, tournament history, final champion and player campaign summary.

- [ ] **Step 1: Add semantic smoke assertions**

Assert the page contains labelled bracket phases, pending-match notice, penalty controls, champion region, history list and tournament summary region.

- [ ] **Step 2: Run smoke tests and verify failure**

Run: `node --test tests/offline.test.js`
Expected: FAIL on missing regions.

- [ ] **Step 3: Implement phase cards and penalty result entry**

Show one horizontally navigable phase at a time on mobile, all phases in columns when space permits, display byes explicitly, prevent opening blocked future matches, and require a valid penalty winner after a tied score.

- [ ] **Step 4: Implement history and summary**

List completed matches newest first with players, teams and score; calculate appearances, wins, draws, losses, goals and team-use frequency from stored matches; announce and highlight the champion.

- [ ] **Step 5: Run tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add index.html styles.css js/app.js tests/offline.test.js
git commit -m "feat: complete knockout and championship history"
```

### Task 8: Mobile and end-to-end tournament acceptance

**Files:**
- Modify: `styles.css`
- Modify: `index.html`
- Create: `tests/manual-tournament-acceptance.md`

**Interfaces:**
- Consumes: completed tournament application.
- Produces: verified complete offline application.

- [ ] **Step 1: Document exact end-to-end cases**

Include: 3-player single round with byes; 4-player home/away with custom and negative points; score correction; 5-player knockout with byes and penalties; match close/reopen preserving teams; championship export/delete/import; invalid import preservation; keyboard-only operation; reduced motion; and 320/390/768/1440 px layouts.

- [ ] **Step 2: Finish responsive tournament styling**

Use bottom navigation on mobile, safe-area-aware match action, sticky table header inside an explicitly scrollable wrapper, phase cards instead of compressed bracket lines, 44 px score controls, and no page-level horizontal overflow.

- [ ] **Step 3: Run the complete automated suite**

Run: `npm test`
Expected: all catalog, draw, storage, wheel, league, knockout and tournament-flow tests PASS.

- [ ] **Step 4: Run local-file browser acceptance**

Open `index.html` through `file://`, execute `tests/manual-acceptance.md` and `tests/manual-tournament-acceptance.md`, inspect console errors, verify zero HTTP(S) requests, and capture desktop/mobile evidence in `work/qa/`.

- [ ] **Step 5: Commit**

```bash
git add index.html styles.css tests/manual-tournament-acceptance.md
git commit -m "test: verify complete offline tournament experience"
```
