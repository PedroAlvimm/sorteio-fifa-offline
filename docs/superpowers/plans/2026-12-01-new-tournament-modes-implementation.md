# New Tournament Modes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add playable Group Stage + Knockout, Best of Three, and King of the Hill formats with persistence, score progression, champions, and dedicated presentation.

**Architecture:** Extend the pure tournament engine with one constructor/progression path per format while retaining the existing stored tournament envelope. `app.js` dispatches rendering and score submission by `format`; pure engine tests pin all rules before UI integration.

**Tech Stack:** Classic JavaScript UMD/CommonJS, Node built-in test runner, DOM APIs, localStorage.

**Spec:** `docs/superpowers/specs/2026-12-01-game-modes-fc-theme-design.md`

## Global Constraints

- Preserve existing `round-robin` and `knockout` behavior and persisted objects.
- New top-level persisted formats are `group-knockout`, `best-of-three`, and `king-of-hill`.
- No dependency, framework, server, remote resource, or storage-key migration.
- Draft, bans, team pool and local crests remain available to every format.
- Dependent completed results are never silently invalidated or rebuilt.

## Review Focus

- Twelve-player group qualification must produce a valid six-player bracket with two best-winner byes and avoid same-group rematches when possible; Task 1 tests it.
- A penalty winner not participating in the match must be rejected; Task 2 pins shared validation.
- A 2–0 Best of Three must never expose or count game three; Task 2 tests early completion.
- King of the Hill with three players must rotate losers to the queue tail and accumulate wins across lost reigns; Task 3 tests the full cycle.
- Reloading any partially completed new mode must render the same next actionable match and never recreate schedules; Task 4 tests stored fixtures.

---

### Task 1: Group stage and knockout engine

**Files:**
- Modify: `js/tournament-engine.js`
- Modify: `tests/tournament.test.js`

**Interfaces:**
- Produces: `createGroupKnockout({ players, pointRules?, rng? })`, `calculateGroupStandings(tournament, groupId)`, `advanceGroupKnockout(tournament)`.
- Data: `{ format:'group-knockout', stage:'groups'|'knockout'|'complete', groups, matches, qualifiedPlayerIds, knockout, championId }`.

- [ ] **Step 1: Write failing tests**

Cover 4/8/12/16 player group sizes, round-robin matches within groups, editable point rules, current tie-break order, advancement only after all group matches, 12-player byes, same-group avoidance when possible, and champion propagation.

- [ ] **Step 2: Verify RED**

Run: `node --test tests/tournament.test.js`
Expected: FAIL on missing exports.

- [ ] **Step 3: Implement grouping and group standings**

Groups are shuffled, contain four players, and reuse round-robin match shape with stable `g-{groupId}-{counter}` IDs.

- [ ] **Step 4: Implement qualification and knockout creation**

Rank qualifiers with the existing standings comparator. For six qualifiers seed two best group winners into byes and pair the others while avoiding same-group rematches when a swap can do so.

- [ ] **Step 5: Extend score recording dispatch**

Group scores update top-level matches; knockout scores delegate to its nested bracket; update `stage` and `championId` without recreating completed data.

- [ ] **Step 6: Verify and commit**

Run: `npm test`
Expected: PASS.

```bash
git add js/tournament-engine.js tests/tournament.test.js
git commit -m "feat: add group and knockout tournament engine"
```

### Task 2: Best-of-three engine and dependent-result locks

**Files:**
- Modify: `js/tournament-engine.js`
- Modify: `tests/tournament.test.js`

**Interfaces:**
- Produces: `createBestOfThree({ players })`, series data `{ format:'best-of-three', matches, seriesWins, championId }`, and `canEditMatch(tournament, matchId)` shared by every format.

- [ ] **Step 1: Write failing tests**

Require exactly two players; pre-create three matches; reject draw without participant penalty winner; finish at 2–0 without game three; finish 2–1; reject editing a match after a dependent result; preserve round-robin editability.

- [ ] **Step 2: Verify RED**

Run: `node --test tests/tournament.test.js`
Expected: FAIL on missing APIs.

- [ ] **Step 3: Add participant-aware penalty validation and edit locks**

`recordMatchScore` rejects penalty IDs outside home/away and throws `RESULT_LOCKED` when `canEditMatch` is false.

- [ ] **Step 4: Implement series constructor/progression**

Alternate home/away, count match winners, mark unused third match `cancelled` after 2–0, and set champion on the second win.

- [ ] **Step 5: Verify and commit**

Run: `npm test`
Expected: PASS.

```bash
git add js/tournament-engine.js tests/tournament.test.js
git commit -m "feat: add best of three series"
```

### Task 3: King-of-the-Hill engine

**Files:**
- Modify: `js/tournament-engine.js`
- Modify: `tests/tournament.test.js`

**Interfaces:**
- Produces: `createKingOfHill({ players, targetWins = 3, rng? })` and sequential score progression in `recordMatchScore`; data `{ format:'king-of-hill', queue, currentKingId, targetWins, wins, matches, championId }`.

- [ ] **Step 1: Write failing tests**

Validate 3–16 players and target 2–5; verify shuffled initial king/challenger; penalty-required draw; winner stays; loser returns to tail; wins remain cumulative after losing the throne; champion at target; previous result locks after next score.

- [ ] **Step 2: Verify RED**

Run: `node --test tests/tournament.test.js`
Expected: FAIL on missing constructor.

- [ ] **Step 3: Implement constructor and sequential progression**

Create only the current actionable match; after recording, append exactly one next match unless champion exists. Store player IDs, not duplicated player objects, in queue/wins.

- [ ] **Step 4: Verify and commit**

Run: `npm test`
Expected: PASS.

```bash
git add js/tournament-engine.js tests/tournament.test.js
git commit -m "feat: add king of the hill mode"
```

### Task 4: Adaptive setup, renderers and persistence

**Files:**
- Modify: `index.html`
- Modify: `js/app.js`
- Modify: `js/storage.js`
- Modify: `tests/storage.test.js`
- Modify: `tests/offline.test.js`
- Modify: `styles.css`

**Interfaces:**
- Consumes: all engine constructors, `recordMatchScore`, `canEditMatch`, and Task 1 plan presets.
- Produces: `renderTournamentSetup(format)`, `renderGroupKnockout(tournament)`, `renderBestOfThree(tournament)`, `renderKingOfHill(tournament)` and tolerant persistence of new fields.

- [ ] **Step 1: Write failing storage and shell tests**

Round-trip fixtures for each new partial format; require new select options, King target control, group tables, series summary, king/queue regions, and no remote resources.

- [ ] **Step 2: Verify RED**

Run: `node --test tests/storage.test.js tests/offline.test.js`
Expected: FAIL on missing UI/format handling.

- [ ] **Step 3: Adapt setup controls**

Show points for round-robin/groups, force two players for series, allow every integer 3–16 and show target 2–5 for King, and validate group counts 4/8/12/16 before draft.

- [ ] **Step 4: Dispatch creation after draft**

Choose the correct engine constructor from `#torneio-formato` while preserving common name, players, point rules, teams and pot IDs.

- [ ] **Step 5: Add dedicated renderers and score actions**

Render group tables plus nested bracket, series score/games, and king/queue/current match. Disable locked scores with a concise explanation. Never recreate engine state during render or navigation.

- [ ] **Step 6: Verify reload and full suite**

Run: `npm test && git diff --check`
Expected: PASS, including partial-mode storage fixtures.

- [ ] **Step 7: Commit**

```bash
git add index.html js/app.js js/storage.js tests/storage.test.js tests/offline.test.js styles.css
git commit -m "feat: connect new tournament modes to the interface"
```

### Task 5: End-to-end acceptance and branch verification

**Files:**
- Modify: `tests/manual-acceptance.md`

**Interfaces:**
- Consumes: completed mode hub and all new tournament formats.
- Produces: recorded acceptance evidence and release-ready branch.

- [ ] **Step 1: Add complete flows**

Document create/save/reload/finish for 4- and 12-player groups, 2–0 and 2–1 series, King rotation/champion, active-tournament guard, keyboard Home selection, and 320/390/768/1440 layouts.

- [ ] **Step 2: Run automated verification**

Run: `npm test && git diff --check && git status --short`
Expected: all tests pass, no whitespace errors, only acceptance file modified.

- [ ] **Step 3: Run available `file://` browser acceptance**

Record each result. If automation policy blocks local URLs, leave only those visual rows explicitly pending and do not claim they were executed.

- [ ] **Step 4: Commit**

```bash
git add tests/manual-acceptance.md
git commit -m "test: verify new game mode flows"
```
