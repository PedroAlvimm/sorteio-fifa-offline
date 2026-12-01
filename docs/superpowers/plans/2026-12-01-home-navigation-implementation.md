# Home Portal and Page Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make a short card-based presentation the initial page, move Kick-Off behind navigation, expose all five application pages, and preserve state while switching pages.

**Architecture:** Keep the buildless single-document application. Semantic sections act as pages and a small navigation controller in `js/app.js` owns visibility, `aria-current`, focus movement, and return behavior; existing draw and tournament engines remain unchanged.

**Tech Stack:** HTML5, CSS3, vanilla JavaScript, Node.js built-in test runner, local `file://` execution.

**Spec:** `docs/superpowers/specs/2026-12-01-home-navigation-design.md`

## Global Constraints

- Continue to work by opening `index.html` directly through `file://`.
- Do not add remote assets, dependencies, frameworks, or network calls.
- Preserve current Kick-Off, quick-draw, tournament, result, and history behavior.
- All visible copy remains Brazilian Portuguese.
- Support keyboard navigation, reduced motion, and widths down to 320 px.
- Do not display the `Offline` badge in the header.

## Review Focus

- A new load must show Home even when local storage contains prior draw state; Task 1 pins this.
- Switching pages must not reset players, selected teams, tournament form state, or history; Task 2 pins this.
- Repeated navigation must leave exactly one visible page and one `aria-current="page"`; Task 2 pins this.
- Result overlays and Back actions must still return to the initiating mode; Task 3 pins this.
- At 320 px the navigation may scroll internally but must not create page-level horizontal overflow; Task 4 pins this.

---

## File Map

- `index.html`: header navigation, Home portal, semantic page containers, existing mode content.
- `styles.css`: portal, page transitions, responsive header/navigation, refined Kick-Off layout.
- `js/app.js`: page registry, navigation events, focus handling, result-return integration.
- `tests/offline.test.js`: static page/navigation/offline contract.
- `tests/navigation.test.js`: pure navigation-state contract without a browser DOM.
- `tests/manual-acceptance.md`: responsive and keyboard verification additions.

### Task 1: Semantic Home portal and page shell

**Files:**
- Modify: `index.html`
- Modify: `tests/offline.test.js`

**Interfaces:**
- Consumes: existing section IDs `fifa-stage`, `config-shell`, `torneio-shell`, `resultado-shell`, and `historico-shell`.
- Produces: navigation targets `inicio`, `kickoff`, `sorteio`, `campeonatos`, `historico`; `#inicio-shell`; `[data-page-target]` controls; `[data-app-page]` sections.

- [ ] **Step 1: Write failing static page-shell assertions**

Assert Home exists, contains the title, `Começar sorteio`, and four mode cards; header contains five page controls; every target maps to a page section; the Offline badge is absent; Home is the only initially visible application page.

- [ ] **Step 2: Verify the focused test fails**

Run: `node --test tests/offline.test.js`
Expected: FAIL because Home and five-page navigation are missing and the Offline badge remains.

- [ ] **Step 3: Implement semantic page markup**

Replace the ARIA tablist with a labelled navigation region using buttons with `data-page-target`. Add `#inicio-shell` with one introduction, `Começar sorteio`, and four accessible mode cards. Mark page sections with `data-app-page`; keep overlays outside the page registry.

- [ ] **Step 4: Run focused tests**

Run: `node --test tests/offline.test.js`
Expected: PASS with no remote resources and exactly five valid page targets.

- [ ] **Step 5: Commit**

```bash
git add index.html tests/offline.test.js
git commit -m "feat: add home portal and semantic pages"
```

### Task 2: Navigation state controller

**Files:**
- Create: `js/navigation.js`
- Create: `tests/navigation.test.js`
- Modify: `index.html`
- Modify: `js/app.js`

**Interfaces:**
- Consumes: Task 1 page IDs and controls.
- Produces: `window.ArenaNavigation.createNavigation({pageIds, initialPage})` returning `{current(), goTo(pageId), subscribe(listener)}`; `goTo` throws `NavigationError('PAGE_UNKNOWN')` for unknown IDs and notifies only on actual changes.

- [ ] **Step 1: Write failing navigation-state tests**

Cover initial page `inicio`, valid transitions, no duplicate notification when selecting the current page, rejection of unknown targets, and preservation of caller-owned state objects across transitions.

- [ ] **Step 2: Verify RED**

Run: `node --test tests/navigation.test.js`
Expected: FAIL because `js/navigation.js` does not exist.

- [ ] **Step 3: Implement the pure navigation controller**

Use a frozen copy of `pageIds`; keep navigation state independent from application data and browser storage.

- [ ] **Step 4: Integrate DOM navigation**

Load `js/navigation.js` before `js/app.js`. Replace `switchMode` with page rendering that hides all inactive `[data-app-page]`, applies one `aria-current="page"`, and moves focus to the active page heading only for user-initiated navigation. Wire the Home CTA and cards through the same controller.

- [ ] **Step 5: Run focused and full tests**

Run: `node --test tests/navigation.test.js tests/offline.test.js && npm test`
Expected: PASS; existing 29 tests remain green plus new navigation tests.

- [ ] **Step 6: Commit**

```bash
git add js/navigation.js tests/navigation.test.js index.html js/app.js
git commit -m "feat: add state-preserving page navigation"
```

### Task 3: Refine Kick-Off and preserve flow returns

**Files:**
- Modify: `index.html`
- Modify: `js/app.js`
- Modify: `styles.css`
- Modify: `tests/navigation.test.js`

**Interfaces:**
- Consumes: Task 2 navigation controller and existing Kick-Off handlers.
- Produces: `openResult(originPage)` and `closeResult()` integration that retains `originPage`; no changes to draw-engine APIs.

- [ ] **Step 1: Add failing origin/return tests**

Test a small pure return-state helper through the navigation module: beginning a transient flow from `kickoff` or `sorteio`, then closing it, returns the recorded origin and clears it; a second close is a no-op.

- [ ] **Step 2: Verify RED**

Run: `node --test tests/navigation.test.js`
Expected: FAIL on missing transient-flow methods.

- [ ] **Step 3: Implement origin tracking and integrate existing results**

Extend the controller with `beginFlow(originPage)` and `endFlow()`. Preserve current result rendering and wheel behavior; Back uses `endFlow()` when an origin exists.

- [ ] **Step 4: Refine Kick-Off hierarchy**

Add a concise page heading and instructions, group country/team/random/invert controls by purpose, keep Casa and Fora panels and all current IDs, and ensure the manual `Pronto` state remains unchanged.

- [ ] **Step 5: Run full tests**

Run: `npm test`
Expected: PASS with no regression in draw, wheel, crests, storage, or tournaments.

- [ ] **Step 6: Commit**

```bash
git add index.html js/app.js js/navigation.js styles.css tests/navigation.test.js
git commit -m "feat: refine kickoff page and result returns"
```

### Task 4: Responsive portal and acceptance

**Files:**
- Modify: `styles.css`
- Modify: `tests/manual-acceptance.md`

**Interfaces:**
- Consumes: completed five-page interface.
- Produces: accepted Home/navigation/Kick-Off experience at supported widths.

- [ ] **Step 1: Document failing acceptance cases**

Add checks for 320×700, 390×844, 768×1024, and 1440×900; Home initial state; all card and header destinations; keyboard focus; state preservation; navigation overflow containment; Kick-Off stacked mobile layout; reduced motion.

- [ ] **Step 2: Implement responsive styling**

Create the Home hero and four-card grid, active header state, controlled small-screen navigation scrolling, page transitions, and mobile Kick-Off stacking. Ensure controls remain at least 44 px high on coarse pointers.

- [ ] **Step 3: Run automated verification**

Run: `npm test && git diff --check`
Expected: PASS and no whitespace errors.

- [ ] **Step 4: Run browser acceptance via `file://`**

Execute the added manual cases, confirm no console errors or HTTP(S) requests, and record results in `tests/manual-acceptance.md`.

- [ ] **Step 5: Commit**

```bash
git add styles.css tests/manual-acceptance.md
git commit -m "test: verify home navigation experience"
```
