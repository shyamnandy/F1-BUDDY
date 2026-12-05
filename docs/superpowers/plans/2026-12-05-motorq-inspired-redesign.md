# Motorq-inspired redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reinvent the F1 Buddy frontend in a calm, warm, Motorq-like design language: top navigation, a live hero
band, numbered section panels, stat rows, delta chips, signal rings, a cream/espresso theme pair and a restyled
assistant, without changing data, API or behaviour.

**Architecture:** Tokens first (`index.css`), then new UI primitives (`Eyebrow`, `Section`, `StatRow`, `DeltaChip`,
`SignalRings`), then the frame (`TopNav`, `MenuSheet`, `HeroBand` replace `Sidebar`, `Header`, `RaceStrip`), then each
page recomposed from sections. Existing component APIs and data hooks stay, so most cards only change look.

**Tech Stack:** React 19, Vite 8, Tailwind v4 (`@theme inline` tokens), Recharts 3, React Query 5, React Router 8,
Vitest 5 + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-05-motorq-inspired-redesign-design.md` (read it; this plan argues from it).

## Global Constraints

- **Never commit or push.** The user commits everything themselves. Where a task ends, leave the changes in the working
  tree and report the files changed.
- No Motorq name, logo, wording, photos or product names anywhere (no "Fuse"). Our chrome car logo stays.
- The live eyebrow says "LIVE REPLAY", never "LIVE" alone; rings animate only while a replay is playing and followed.
- In Live mode nothing may reveal a lap after the cut (the hero headline included).
- No new dependencies except the Manrope web font from Google Fonts (`wght@300;400;500;600`).
- No backend or API changes. Everything comes from existing hooks in `frontend/src/hooks/queries.ts`.
- Type scale (spec 7.1): hero headline `clamp(30px, 3vw, 44px)` 300 −0.02em lh 1.08; section heading 30 px 300
  −0.015em; stat numeral 40–44 px 300 tabular; race clock 40 px 300 tabular; card title 16 px 500; body 14 px 400,
  small 13 px; eyebrow 11.5 px 500 uppercase +0.08em. No weight above 600.
- Radii: section panel 24 px (padding 32 px desktop, 20 px phones); inner card 16 px; buttons and chips 8 px. 8 px
  spacing grid. Content max width 1440 px.
- Orange buttons: `--accent` fill with **dark** (`--fg` of the light theme) text.
- WCAG AA: text 4.5:1, UI parts and chart marks 3:1 against their surface; every new token pair has its ratio in a
  comment beside it in `index.css`.
- Heading levels: page `h1` (screen-reader only), section `h2`, card `h3`.
- Links keep the query string. Lap slider, Ask about this, Behind this answer, full-page assistant, admin replay
  control, Live / Full race, persona switch and both themes keep working.
- Each task ends green: `npm run typecheck`, `npm run lint`, `npx vitest run` (from `frontend/`).
- Project rule (CLAUDE.md): before exploring code, run `graphify query "<question>"`; if the command fails (it currently
  returns "Permission denied"), read files directly. After the last task, try `graphify update .`.

## Skills: where each one is used

Load a skill once, where it decides something; don't load design skills inside every subagent.

| Skill | Where | Why |
|---|---|---|
| `frontend-design` | Controller, once before Task 1; distil its relevant guidance into the Task 1–3 subagent prompts | Aesthetic decisions for tokens and primitives |
| `design-system` | Task 1 | Token layering (primitive → semantic) and the contrast-annotated token file |
| `dataviz` | Task 4 (charts, callouts) and Task 2's `StatRow` | Chart marks, axes, tooltips, stat tiles |
| `ui-ux-pro-max` | Task 6 (top nav and dropdown menus) | Navigation and menu interaction plus accessibility rules |
| `superpowers:test-driven-development` | Every task with new logic (Tasks 1, 2, 4, 5, 6, 9) | Failing test first |
| `run` | Task 12 (demo checkpoint) and Task 17 | Launch the app and screenshot 1440 × 800 and 390 px |
| `impeccable` (audit and polish) + the `impeccable-finish-reviewer` agent | Task 17 | Independent design-quality review against the spec |
| `impeccable-documenter` agent | Task 17 | Record `DESIGN.md` from the shipped build (useful in the interview) |
| `superpowers:verification-before-completion` | End of every task | Evidence before "done" |
| `superpowers:requesting-code-review` | After Task 12 and after Task 17 | Whole-branch review |

Not used: `apple-hig-designer` (replaced by this direction), `ui-styling` (shadcn, which we don't use), `brand`,
`banner-design`, `slides`, `design`.

## Review Focus

1. Race state where P2 is lapped, P2's gap is null, the first row is retired, or only one car runs: the hero headline
   must still read correctly and never name a retired car as leader (tests in Task 5).
2. OpenF1 `full_name` has an uppercase surname ("Max VERSTAPPEN", "Andrea Kimi ANTONELLI", "Guanyu ZHOU"); a missing
   `full_name` falls back to the acronym: names in the headline are title-cased surnames (tests in Task 5).
3. Live-mode cut on a race whose `total_laps` is 0 or unknown: never "wins" (tests in Task 5); callouts never show a
   period that starts after the current lap (tests in Task 4).
4. Dropdown menus driven by keyboard only, and by touch (no hover): Enter or Arrow Down opens, arrows move, Escape closes
   and returns focus to the trigger, a click toggles without the hover timer fighting it (tests in Task 6).
5. Users who ask for reduced motion: signal rings never animate; a stopped replay never shows a pulsing ring
   (tests in Task 2 and Task 8).

---

### Task 1: Visual system tokens, Manrope, light default

**Skills:** `design-system`; the controller's `frontend-design` brief.

**Files:**
- Modify: `frontend/src/index.css` (token blocks, `@theme inline`, `body`, keyframes)
- Modify: `frontend/index.html` (font link, pre-paint theme script)
- Modify: `frontend/src/state/preferences.tsx` (theme default)
- Modify: `frontend/src/utils/colour.ts` (`CARD_SURFACE`)
- Create: `frontend/tests/tokens.test.ts`
- Modify: `frontend/tests/preferences.test.tsx`, `frontend/tests/colour.test.ts` (only if a value it pins changes)

**Interfaces:**
- Produces CSS custom properties, in both `:root, [data-theme="light"]` and `[data-theme="dark"]`, every existing
  name kept (`--bg --fg --muted --line --card --card-line --seg --seg-on --strip --dot --bubble --field-line --accent
  --accent-ink --accent-fill --shadow --green --amber --red --tyre-hard --tyre-hard-ring --heat --trace-tools`) plus new
  `--panel --panel-line --contrast-bg --contrast-bg-2 --contrast-fg --contrast-muted --chip --ring`.
- Produces Tailwind colours `bg-panel border-panel-line bg-contrast-bg text-contrast-fg text-contrast-muted bg-chip
  stroke-ring` (via `--color-*` in `@theme inline`) and `--font-sans: "Manrope", system-ui, sans-serif`.
  `--font-display` is removed.
- Produces `@keyframes ring` (scale 0.6 → 1.6, opacity 0.6 → 0) and `@keyframes fade` (opacity 0 → 1), used by
  Task 2.
- Produces `CARD_SURFACE = { light: <light --card>, dark: <dark --card> }`, equal to the CSS values.

- [ ] **Step 1: Write `tests/tokens.test.ts`** reading `src/index.css` with `readFileSync(new URL("../src/index.css",
  import.meta.url), "utf8")`, parsing each theme block's `--name: #hex` pairs into a map, and asserting with
  `contrast()` from `utils/colour.ts`, for **both** themes:
  - `fg` on `bg`, `panel`, `card` ≥ 4.5; `muted` on `bg`, `panel`, `card` ≥ 4.5; `accent-ink` on `bg`, `panel`, `card`
    ≥ 4.5;
  - light `fg` on `accent` ≥ 4.5 (dark text on orange buttons);
  - `contrast-fg` and `contrast-muted` on `contrast-bg` and `contrast-bg-2` ≥ 4.5;
  - `field-line` on `card` ≥ 3; `green`, `amber`, `red` on `card` ≥ 3;
  - `CARD_SURFACE.light === light card` and `CARD_SURFACE.dark === dark card` (case-insensitive).
- [ ] **Step 2: Change the first theme test in `tests/preferences.test.tsx`** to "is light until the user flips it,
  even on a dark device, then remembers": `stubDevice(true)`, render, expect `"light"`; flip, expect `"dark"` and
  `localStorage["ti.theme"] === "dark"`; remount, expect `"dark"`. The "link forces a theme" and "storage throws" tests
  stay.
- [ ] **Step 3: Run** `npx vitest run tests/tokens.test.ts tests/preferences.test.tsx`. Expected: FAIL (old values,
  device default).
- [ ] **Step 4: Implement.** Token values from spec 7.1 (Paper and Espresso columns), tuned until Step 1 passes, with
  the ratio in a comment beside each pair. Re-value the kept tokens in the same warm family: `--seg` ≈ panel, `--seg-on`
  = card, `--strip` = bg, `--bubble` ≈ panel, `--card-line` = line, `--accent-fill` = `--accent`. Remove the `body`
  radial-gradient glow. Leave `.glass`, `glass-panel`, `glass-bubble` and `spark-orb` alone for now (their last users go
  in Tasks 3, 7 and 11). `index.html`: replace the Barlow link with Manrope; the pre-paint script falls back to `"light"`
  instead of `matchMedia`. `preferences.tsx`: `theme = chosenTheme ?? "light"`, drop the device subscription. The two
  `font-display` users (`RaceStrip.tsx`, which Task 8 replaces, and any other) switch to `font-sans`.
- [ ] **Step 5: Run** `npx vitest run`, `npm run typecheck`, `npm run lint`. Expected: all PASS.

### Task 2: New primitives: Eyebrow, Section, ContrastPanel, StatRow, DeltaChip, SignalRings

**Skills:** `dataviz` (for `StatRow` only); the controller's `frontend-design` brief.

**Files:**
- Create: `frontend/src/components/ui/Eyebrow.tsx`, `Section.tsx`, `Stat.tsx`, `DeltaChip.tsx`, `SignalRings.tsx`
- Create: `frontend/tests/primitives.test.tsx`

**Interfaces (produced):**
- `SignalRings({ active, className }: { active: boolean; className?: string }): JSX.Element`: `<svg aria-hidden>` with
  3–4 concentric circles in `stroke-ring`. Only when `active`, the circles carry
  `motion-safe:animate-[ring_2.4s_ease-out_infinite]` (staggered delays).
- `Eyebrow({ children, tone = "accent" }: { children: ReactNode; tone?: "accent" | "muted" | "live" }): JSX.Element`: a
  `<p>` with a dot then uppercase text. `tone="live"` puts a solid orange dot inside `<SignalRings active />`, adds
  `data-testid="live-signal"` on the dot wrapper and an `sr-only` "Replay playing". Other tones: static dot with a soft
  orange halo (`accent`) or a muted dot.
- `interface SectionProps { index?: string; eyebrow?: string; title: string; lede?: string; actions?: ReactNode;
  children: ReactNode; tone?: "panel" | "contrast"; layout?: "stacked" | "side"; compact?: boolean }`
- `Section(props: SectionProps)`: `<section aria-labelledby={id}>` with radius 24 and the panel padding; `index` in a
  small orange square badge (dark text); `eyebrow` via `Eyebrow`; `title` as `<h2 id>` in the section-heading style;
  `lede` muted 14 px; `actions` right-aligned in the heading row. `compact` puts eyebrow and title on one line and
  hides `lede`. `layout="side"`: from `@5xl` heading column on the left (about 1/3), content right. Children are wrapped
  in `<div className="grid min-w-0 gap-4 @2xl:grid-cols-12">` so `Cell` keeps working. `tone="contrast"`: background
  `linear-gradient(--contrast-bg, --contrast-bg-2)`, text `text-contrast-fg`, muted text `text-contrast-muted`.
- `ContrastPanel(props: Omit<SectionProps, "tone">)` = `<Section {...props} tone="contrast" />`, exported from
  `Section.tsx`.
- `StatRow({ children, label }: { children: ReactNode; label?: string })`: `<dl aria-label={label}>` wrapping a responsive
  row (2–5 items, wraps).
- `Stat({ value, label, delta, detail }: { value: ReactNode; label: string; delta?: ReactNode; detail?: string })`: a
  `<div>` with a hairline top rule (`border-t border-line`), `<dd>` value in the stat-numeral style plus `delta` beside
  it, `<dt>` label 13 px muted under it (put `<dt>` after `<dd>` visually with flex order, but keep `<dt>` first in the
  DOM), optional `detail` 13 px muted. The value's wrapper is keyed by the value and fades in
  (`motion-safe:animate-[fade_200ms_ease-out]`), so a changing number cross-fades instead of counting (spec 7.8).
- `DeltaChip({ label, delta, arrow, trend, icon }: { label?: string; delta: string; arrow: "up" | "down" | "none";
  trend: "better" | "worse" | "neutral"; icon?: ReactNode })`: an inline-flex chip, `bg-chip`, hairline border, soft
  shadow, radius 8, 12–13 px. The arrow (`↑` / `↓`, `aria-hidden`) and the delta get `text-accent-ink` (better),
  `text-red` (worse) or `text-muted` (neutral).

- [ ] **Step 1: Write `tests/primitives.test.tsx`:**
  - `Section` with `title="Where everyone stands"` and `index="01"` → `getByRole("region", { name: "Where everyone
    stands" })` exists, contains a level-2 heading with that name and the text "01".
  - `ContrastPanel` renders a region whose class list includes `text-contrast-fg`.
  - `StatRow`/`Stat` with `value="2.4 s" label="Gap P1–P2"` → `getByRole("term")` has "Gap P1–P2" and
    `getByRole("definition")` has "2.4 s".
  - `DeltaChip delta="+3" arrow="up" trend="better" label="Places"` → text "Places", "↑", "+3"; the delta element's
    class contains `text-accent-ink`. With `trend="worse"` it contains `text-red`.
  - `SignalRings active={false}` → no element whose `class` contains `animate`; `active` → every circle's class
    contains `motion-safe:animate-`.
  - `Eyebrow tone="live"` → `getByTestId("live-signal")` and the text "Replay playing"; `tone="accent"` → no
    `live-signal`.
- [ ] **Step 2: Run** `npx vitest run tests/primitives.test.tsx`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the five files to the interfaces above.
- [ ] **Step 4: Run** `npx vitest run tests/primitives.test.tsx`, then the full suite, typecheck and lint. Expected:
  PASS.

### Task 3: Restyle the shared UI components

**Skills:** the controller's `frontend-design` brief.

**Files:**
- Modify: `frontend/src/components/ui/Card.tsx`, `Badge.tsx`, `SeverityBadge.tsx`, `SegmentedControl.tsx`,
  `Select.tsx`, `Skeleton.tsx`, `EmptyState.tsx`, `ErrorState.tsx`, `LockedCard.tsx`, `WakingBanner.tsx`,
  `HistoricalReplayBadge.tsx`, `ChartTable.tsx`
- Modify: `frontend/tests/ui.test.tsx` (one new test)

**Interfaces:**
- `Card` keeps its props and gains `surface?: "card" | "none"` (default `"card"`). `"card"`: `rounded-2xl bg-card p-5`,
  no border, no shadow. `"none"`: no background, no padding, colours inherited (for cards inside a `ContrastPanel`).
  The title becomes `<h3>` 16 px weight 500; subtitle 13 px muted.
- Every other component keeps its API; only classes change: pills become 8 px radius, `Select`'s popover drops `.glass`
  for `bg-card` with a hairline border and a soft warm shadow, `SegmentedControl` gets a `bg-panel` track with a
  `bg-card` "on" segment and a hairline, and `Skeleton` gets a warm shimmer on `bg-panel`.

- [ ] **Step 1: Add a test to `tests/ui.test.tsx`:** "a card's title is a level-3 heading and `surface="none"` drops its
  surface". Render `<Card title="Takeaways" surface="none">x</Card>`, expect
  `getByRole("heading", { level: 3, name: "Takeaways" })`, and expect the section's class not to contain `bg-card`.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** the restyles. Grep the tests for `level: 2` queries that named card titles, and change them to
  `level: 3` (titles only; section headings come later).
- [ ] **Step 4: Run** the full suite, typecheck and lint. Expected: PASS.

### Task 4: Chart style and callout chips

**Skills:** `dataviz`.

**Files:**
- Create: `frontend/src/components/charts/chartStyle.ts`, `frontend/src/components/charts/ChartCallouts.tsx`,
  `frontend/src/utils/callouts.ts`
- Modify: `frontend/src/components/charts/StackedChart.tsx`, `frontend/src/components/driver/LapTimesChart.tsx`,
  `frontend/src/components/overview/GapChart.tsx`, `frontend/src/components/overview/PositionChart.tsx`,
  `frontend/src/components/SpeedChart.tsx`
- Create: `frontend/tests/callouts.test.ts`

**Interfaces (produced):**
- `chartStyle.ts` exports prop objects to spread onto Recharts elements: `GRID` (`vertical: false`,
  `stroke: "var(--line)"`, `strokeWidth: 1`), `AXIS` (`axisLine: false`, `tickLine: false`,
  `tick: { fill: "var(--muted)", fontSize: 12 }`), `TOOLTIP` (`contentStyle` with `background: var(--card)`, a hairline
  `var(--line)` border, radius 12, a soft shadow and 13 px text; `cursor` in `var(--line)`).
- `interface Callout { lap: number; label: string; kind: "now" | "SC" | "VSC" | "RED" }`
- `chartCallouts(periods: PeriodSpan[], lap: number | undefined, totalLaps: number): Callout[]`: at most 3. First
  `{ kind: "now", lap, label: "Lap {lap}" }` when `lap` is set and > 0. Then the latest periods with
  `start_lap !== null && start_lap <= (lap ?? totalLaps)`, newest first. Labels: "Safety Car · L{start}–{end}",
  "Virtual Safety Car · L{start}–{end}", "Red flag · L{start}"; an `end_lap` of null or beyond `lap` gives
  "… · from L{start}".
- `ChartCallouts({ callouts, totalLaps, plotLeft, plotRight }: { callouts: Callout[]; totalLaps: number;
  plotLeft: number; plotRight: number })`: an absolutely positioned overlay (`pointer-events-none`, hidden below `@2xl`)
  placing one `DeltaChip`-styled chip per callout. The chip sits at
  `left: calc(plotLeft px + (lap − 1)/(totalLaps − 1) × (100% − plotLeft px − plotRight px))`, clamped inside the box.
  `plotLeft` and `plotRight` are the chart's own margins plus the y-axis width.

- [ ] **Step 1: Write `tests/callouts.test.ts`:**
  - an SC period starting after `lap` is excluded;
  - `start_lap: null` is skipped;
  - never more than 3 results, with "now" first;
  - an SC `{start_lap: 12, end_lap: 15}` at lap 30 → `"Safety Car · L12–15"`;
  - an SC with `end_lap: 40` at lap 30 → `"Safety Car · from L12"`;
  - `lap` undefined and `totalLaps` 51 → no "now" item.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** `callouts.ts`, `chartStyle.ts` and `ChartCallouts.tsx`. Apply `GRID`, `AXIS` and `TOOLTIP`
  to all five chart files. Change `teamColour`'s fallback in `utils/format.ts` from `#a1a1aa` to a warm grey
  (`#9A9088`), keeping `readableOn` in front of it. Draw highlighted-driver lines at 2 px and the others at 1.25 px with reduced opacity, as
  today. Put `ChartCallouts` on `PositionChart` (periods from `useDashboard().session.data?.periods`, already cut in Live
  mode by `cutPeriods`, and the dashboard lap). The same facts stay in each chart's `ChartTable`.
- [ ] **Step 4: Run** the full suite (`ProgressCharts`, `SpeedChart`, `StackedChart` tests must stay green),
  typecheck and lint. Expected: PASS.

### Task 5: The hero headline (`raceHeadline`)

**Skills:** `superpowers:test-driven-development`.

**Files:**
- Create: `frontend/src/utils/headline.ts`
- Create: `frontend/tests/headline.test.ts`

**Interfaces (produced):**
- `surname(driver: Driver | undefined, acronym: string | null | undefined): string`: the trailing run of all-uppercase
  words in `full_name`, title-cased ("Max VERSTAPPEN" → "Verstappen", "Andrea Kimi ANTONELLI" → "Antonelli"). If no
  word is all-uppercase, the last word. Without `full_name`, the acronym. Without either, "—".
- `raceHeadline(state: RaceState | undefined, drivers: Driver[] | undefined, place = "Baku"): string`

Rules, in order:
1. `state` undefined → "Waiting for the race data".
2. `lap === 0` → "Lights out in {place}".
3. The leader is the first row by `position` that isn't `retired`; P2 is the next one that isn't retired. No leader →
   "Waiting for the first lap".
4. Chequered: `track_status.status === "CHEQUERED"`, or `total_laps > 0 && lap >= total_laps` → "{L} wins in {place}".
5. SC → "Safety Car — {L} leads the field"; VSC → "Virtual Safety Car — {L} leads the field"; RED → "Red flag — {L}
   leads the field".
6. No P2, P2 has `laps_behind > 0`, or P2's `behind_leader_s` is null → "{L} leads on lap {lap}".
7. P2's `behind_leader_s < 1.0` → "{L} and {P2} split by {gap} s"; otherwise "{L} leads {P2} by {gap} s". `gap` uses
   `toFixed(1)`.

- [ ] **Step 1: Write `tests/headline.test.ts`.** Build `RaceState` objects from `tests/api-fixtures.ts`
  (`fx.raceState30`) with overrides. Assert each rule with exact strings, plus these from Review Focus:
  - a retired first row is skipped;
  - one car running → rule 6;
  - `total_laps: 0` at lap 30 is not chequered;
  - lap 50 of 51 is not "wins";
  - the `surname` cases above, and `surname(undefined, "VER") === "VER"`.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** `headline.ts`.
- [ ] **Step 4: Run** it. Expected: PASS.

### Task 6: Navigation model and TopNav with dropdown menus

**Skills:** `ui-ux-pro-max` (navigation, menus, accessibility).

**Files:**
- Modify: `frontend/src/components/layout/nav.ts`
- Create: `frontend/src/components/layout/TopNav.tsx`, `frontend/src/components/layout/NavMenu.tsx`
- Modify: `frontend/src/state/assistant.tsx` (box id and focus helper),
  `frontend/src/components/assistant/Composer.tsx` (uses the box id)
- Create: `frontend/tests/TopNav.test.tsx`

**Interfaces (produced):**
- `nav.ts`: `NavItem` gains `group?: "Analysis" | "Pipeline"` (Driver, Compare, Anomalies → Analysis; Replay, Admin →
  Pipeline); `bottom` is removed. New `type NavEntry = { kind: "link"; item: NavItem } | { kind: "menu"; label:
  "Analysis" | "Pipeline"; items: NavItem[] }` and `navEntries(): NavEntry[]` in the order Overview, Analysis, Pipeline,
  Assistant. `pageMeta` is unchanged.
- `state/assistant.tsx`: `export const ASSISTANT_BOX_ID = "assistant-box"`. Composer's textarea uses it as its `id` (its
  label `htmlFor` too). `useSummonAssistant(): () => void`: when docked, it focuses `#assistant-box`; otherwise it calls
  `setOpen(true)`.
- `TopNav({ onMenu }: { onMenu(): void })`: a sticky `<header>`, 64 px tall, `bg-bg/92` with a backdrop blur, and a
  hairline bottom border once `scrollY > 0`. Contents:
  - left: `F1Logo` (`w-14`) plus "F1 Buddy", 16 px weight 500;
  - centre, from lg: `<nav aria-label="Pages">` with the entries;
  - right: the persona `SegmentedControl`, the theme button (keeps its accessible names "Switch to dark theme" /
    "Switch to light theme") and **Ask Buddy** (`id={ASSISTANT_TOGGLE_ID}`, `aria-controls={ASSISTANT_PANEL_ID}`,
    `aria-expanded` below xl, `onClick={useSummonAssistant()}`, orange fill with dark text). It is hidden on `/assistant`;
  - below lg: the menu button (`id={MENU_TOGGLE_ID}`, "Open menu"), exported from `TopNav.tsx`.
- `NavMenu({ label, items, extra }: { label: string; items: NavItem[]; extra?: ReactNode })`: a disclosure, not
  `role="menu"`.
  - The trigger is `<button aria-expanded aria-controls>`. The panel is a `bg-card` popover with an uppercase group label
    and each link (keeps the query string), with the item's `subtitle` as a muted second line.
  - The current page's link has `aria-current="page"`, and the trigger gets `data-current` when it holds the current page.
  - Opening: a click toggles. Enter, Space or Arrow Down opens and focuses the first link. Mouse hover opens after
    120 ms and leaving closes after 200 ms, for `pointerType === "mouse"` only.
  - Inside: Arrow Up and Down move between links. Escape closes and focuses the trigger. Clicking outside or tabbing out
    closes.
  - `extra` renders as a third column. Analysis passes `<LiveTile />`: current lap / total, leader acronym and track
    status from `useDashboard()`.
- The page's `document.title` effect moves from `Header` into `TopNav`.

- [ ] **Step 1: Write `tests/TopNav.test.tsx`** using `renderApp` and `stubApi` with the routes from
  `tests/Sidebar.test.tsx`:
  - the Pages nav shows "Overview", "Analysis", "Pipeline", "Assistant" in order;
  - clicking "Analysis" sets `aria-expanded="true"` and shows links "Driver", "Compare", "Anomalies", each `href`
    containing `?session=11377&lap=9&drivers=3,63`;
  - Escape closes it and focuses the trigger;
  - focusing the trigger and pressing Arrow Down opens it with "Driver" focused, and Arrow Down again focuses "Compare";
  - at `/driver?session=11377` the Analysis trigger has `data-current` and its open "Driver" link has
    `aria-current="page"`;
  - "Ask Buddy" (with `stubDevice` and the docked query false) opens `getByRole("dialog", { name: "Assistant" })`;
  - `navEntries()` returns the order above (a unit check).
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** `nav.ts`, `NavMenu.tsx`, `TopNav.tsx` and the assistant helpers. Mount `TopNav` in
  `AppShell` in place of `Header` for now (the corner's `ViewSwitch` and `StatusChip` stay rendered above the current
  `RaceStrip` until Task 8). Update `tests/Shell.test.tsx` "switches persona and theme from the header" to find the
  controls in the top bar.
- [ ] **Step 4: Run** the full suite, typecheck and lint. Expected: PASS (`Sidebar.test.tsx` may still pass; it is
  ported in Task 7).

### Task 7: Menu sheet, shell grid, and removing the sidebar

**Files:**
- Create: `frontend/src/components/layout/MenuSheet.tsx`
- Modify: `frontend/src/components/layout/AppShell.tsx`, `frontend/src/components/assistant/AssistantPanel.tsx`
  (sticky offset only)
- Delete: `frontend/src/components/layout/Sidebar.tsx`, `RailTip.tsx`, `Header.tsx`; unused icons in `icons.tsx`
- Move tests: `frontend/tests/Sidebar.test.tsx` → `frontend/tests/MenuSheet.test.tsx`

**Interfaces:**
- `MenuSheet({ open, onClose }: { open: boolean; onClose(): void })`: the old `Sidebar` `Drawer` behaviour, ported
  as is (`role="dialog"`, `aria-label="Menu"`, `aria-modal`, focus on the current page's link, Escape and backdrop
  close, closes when the window grows past lg, focus returns to `#menu-toggle` even when a click didn't focus it). It
  lists the same groups as `navEntries()` with uppercase group labels.
- `AppShell` layout:
  - `TopNav` across the full width;
  - below it, the grid `xl:grid-cols-[minmax(0,1fr)_400px]` with an assistant, or one column without;
  - the middle column centred at max width 1440 px with `@container`;
  - the sr-only `<h1>{pageMeta(pathname).title}</h1>` moves into `AppShell`.
- The docked assistant becomes `xl:top-16 xl:h-[calc(100dvh-4rem)]`.

- [ ] **Step 1: Port the tests.** Rename `tests/Sidebar.test.tsx` to `tests/MenuSheet.test.tsx`. Change its first test
  to "the menu sheet lists every page by group, keeps the query string and marks the current page". The sheet's links
  should be "Overview", "Driver", "Compare", "Anomalies", "Replay", "Admin", "Assistant". The drawer, Escape, Safari-focus
  and `pageMeta` tests stay as they are.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** `MenuSheet`, the `AppShell` grid, the assistant offset, and the deletions. Update
  `tests/Shell.test.tsx` "names the page … keeps the assistant in its own column" to the new structure.
- [ ] **Step 4: Run** the full suite, typecheck and lint. Expected: PASS. Grep finds no `Sidebar`, `RailTip` or
  `Header` imports.

### Task 8: The live hero band

**Files:**
- Create: `frontend/src/components/layout/HeroBand.tsx` (absorbs `RaceStrip`'s `RaceClock`, `weather()`, `STATUS`,
  `sentence()`)
- Delete: `frontend/src/components/race/RaceStrip.tsx`
- Modify: `frontend/src/components/layout/AppShell.tsx`, `frontend/src/components/race/LapSlider.tsx` (look only),
  `frontend/src/components/layout/ViewSwitch.tsx`, `frontend/src/components/layout/StatusChip.tsx` (look only)
- Move tests: `frontend/tests/RaceStrip.test.tsx` → `frontend/tests/HeroBand.test.tsx`

**Interfaces:**
- `heroEyebrow({ playing, live }: { playing: boolean; live: boolean }): string` (exported): `playing` → "Live replay";
  `live` (Live mode, not playing) → "Lap by lap"; otherwise → "Full race". `live` comes from `useView()`, and `playing`
  is `clock.signal`.
- `HeroBand({ session, state, drivers, loading, clock, live }: { session?: SessionSummary; state?: RaceState;
  drivers?: Driver[]; loading: boolean; clock?: ClockRun; live: boolean })`, laid out per spec 7.4:
  - **Row 1:** `Eyebrow` (`tone="live"` while playing, otherwise `"accent"`) with "{heroEyebrow} · {circuit or location}
    · {date}"; on the right, `ViewSwitch` and `StatusChip`.
  - **Row 2, headline:** `<p aria-live="polite">{raceHeadline(state, drivers, session.location ?? "Baku")}</p>`.
  - **Row 2, stat row:** race clock (40 px, ticking), "34 / 51" lap, track status (bar plus words, with the latest
    message muted and truncated with `title`), weather readings.
  - **Layout:** from `@[80rem]` the headline and the stat row sit side by side (`grid-cols-[minmax(0,1fr)_auto]`);
    below that they stack.
  - **Loading:** a skeleton labelled "Loading the race".
- `ClockRun` moves to `HeroBand.tsx` and is exported from there.
- `LapSlider` keeps its props and behaviour. Its track becomes a 2 px line, the thumb an orange 14 px dot, and SC/VSC
  periods soft amber segments.

- [ ] **Step 1: Port `RaceStrip.test.tsx` to `HeroBand.test.tsx`.** Same cases: place, lap of total, clock ticking,
  Safety Car, long message in `title`, dashes, skeleton. Add:
  - the headline "Verstappen leads Russell by {gap} s" (from the `raceState30` fixture, using its actual gap) in an
    element with `aria-live="polite"`;
  - `heroEyebrow` returns all three strings;
  - with `clock.signal` false, `queryByTestId("live-signal")` is null.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement.** In `AppShell`, render `HeroBand` under `TopNav` in the middle column, with `drivers` from
  `useDrivers(sessionKey)`, then `WakingBanner`, then `LapSlider`, then the error state. Remove the interim corner from
  Task 6.
- [ ] **Step 4: Run** the full suite. The `Shell.test.tsx` signal tests ("green signal on", "no green signal") must
  pass through the `live-signal` test id. Also run typecheck and lint. Expected: PASS.

### Task 9: Fan Overview as sections

**Files:**
- Create: `frontend/src/utils/raceNow.ts`, `frontend/tests/raceNow.test.ts`
- Modify: `frontend/src/utils/raceNumbers.ts` (export `lapOnePosition`), `frontend/src/pages/FanOverview.tsx`,
  `frontend/src/components/race/RunningOrderCard.tsx`, `frontend/src/components/overview/TakeawaysCard.tsx`
- Modify: `frontend/tests/FanOverview.test.tsx`

**Interfaces:**
- `raceNumbers.ts`: export `lapOnePosition(progress: RaceProgress, driverNumber: number): number | null`. This is the
  existing internal `lapOne(of(n))` logic, which `raceNumbers` now calls through the export.
- `raceNow.ts`: `raceNowStats(state: RaceState): { gap: string; fastest: { value: string; who: string } | null; stops:
  number; retired: number }`. `gap` is P2's `behind_leader_s` as "2.4 s", or "—". `fastest` comes from
  `state.fastest_lap`, formatted like the existing lap-time formatter in `utils/format.ts`. `stops` sums `order[].stops`;
  `retired` counts `order[].retired`. Also `placesGained(progress: RaceProgress | undefined, driverNumber: number,
  position: number): number | null` = `lapOnePosition − position`.
- `RunningOrderCard` gains an optional `gained?: (driverNumber: number) => number | null`. When it returns a value other
  than 0, the row shows `<DeltaChip delta={signed} arrow={up|down} trend={better|worse} />` with the sr-only text
  "places since lap 1".
- `TakeawaysCard` gains `surface?: "card" | "none"`, passed to `Card`.
- `FanOverview` is composed of:
  - `Section index="01" eyebrow="The race now" title="Where everyone stands" compact`: a `StatRow` (Gap P1–P2, Fastest
    lap, Pit stops, Retired), then Running order (`Cell span="s" narrow="l"`, with `gained`) and `GapChart` (`Cell
    span="l"`);
  - `Section index="02" eyebrow="How it unfolded" title="The race, lap by lap"`: `PositionChart` full, then
    `RaceStoryCard`, `HighlightsCard`, `ResultCard` (s/s/s);
  - `Section index="03" eyebrow="Strategy" title="Tyres, teammates and sectors"`: `TyreStrategyCard` (l),
    `TeammateBattlesCard` (s), `SectorHeatMap` (full);
  - `ContrastPanel eyebrow="Buddy's read" title="What the data says"`: `TakeawaysCard persona="fan" surface="none"`,
    with an action button "Ask Buddy about this race" (orange, dark text) calling `useSummonAssistant()`.

  `HighlightedDrivers` stays first.

- [ ] **Step 1: Write `tests/raceNow.test.ts`:**
  - `raceNowStats(fx.raceState30)` gives the fixture's P2 gap, stops sum and retired count;
  - a null gap gives "—";
  - `placesGained` returns `null` without progress and `start − position` with it.

  Add to `FanOverview.test.tsx`: the level-2 headings are, in order, "Where everyone stands", "The race, lap by lap",
  "Tyres, teammates and sectors", "What the data says"; and clicking "Ask Buddy about this race" opens the Assistant
  dialog.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the full suite, typecheck and lint. Expected: PASS.

### Task 10: Engineer Overview as sections; KpiTile → Stat

**Files:**
- Modify: `frontend/src/components/engineer/KpiCard.tsx`, `frontend/src/pages/EngineerOverview.tsx`
- Delete: `frontend/src/components/ui/KpiTile.tsx`
- Modify: `frontend/tests/EngineerOverview.test.tsx`

**Interfaces:**
- `KpiCard` keeps its name and data. It renders a `StatRow`, each former tile becoming `Stat`, with its badge as `delta`.
  It no longer wraps itself in `Card`.
- `EngineerOverview` is composed of:
  - `Section index="01" eyebrow="Data summary" title="What arrived" compact`: `KpiCard` (full) and `DataTrustCard`;
  - `Section index="02" eyebrow="Pace" title="Who is quick"`: `PaceTable` (l) and the speed trace (s, `fit`);
  - `Section index="03" eyebrow="Detection" title="What the detector found"`: `StrongestAnomalies` (m) and the running
    order (m);
  - `ContrastPanel eyebrow="Buddy's read" title="What the data says"`: `TakeawaysCard persona="engineer"
    surface="none"` and the Ask Buddy button.

- [ ] **Step 1: Update `EngineerOverview.test.tsx`** to expect the four level-2 headings in order. Existing KPI
  assertions should look figures up by `getByRole("term", { name })` / text, not by tile structure.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** and delete `KpiTile.tsx`.
- [ ] **Step 4: Run** the full suite, typecheck and lint. Expected: PASS.

### Task 11: Assistant panel and full page

**Skills:** the controller's `frontend-design` brief.

**Files:**
- Create: `frontend/src/components/assistant/LogoStage.tsx`
- Modify: `frontend/src/components/assistant/AssistantPanel.tsx`, `Conversation.tsx`, `AnswerView.tsx`,
  `Composer.tsx`, `Framing.tsx`, `LiveProgress.tsx`, `Suggestions.tsx`, `AskAboutThis.tsx`, `styles.ts`
- Modify: `frontend/src/pages/AssistantPage.tsx`, `frontend/src/index.css` (delete `.glass`, `glass-panel`,
  `glass-bubble`; rebuild `spark-orb` from `--accent` to a deeper orange)
- Modify: `frontend/tests/AssistantPanel.test.tsx`

**Interfaces:**
- `LogoStage({ className }: { className?: string })`: the empty-chat car.
  - Renders `F1Logo` over a radial gradient of `--contrast-bg` fading to transparent, about 1.6× the car's width, with
    a faint warm floor shadow under the car.
  - In the dark theme the gradient is off (`dark:bg-none` on the stage element).
  - `Conversation`'s empty state uses it in place of the bare `F1Logo`.
- Panel header: a `bg-contrast-bg` band holding `F1Logo` (`w-11`) and "Race assistant" (`text-contrast-fg`); the
  expand and close buttons use `text-contrast-fg`.
- `Framing`: a `bg-panel` tile with `Eyebrow tone="muted"` "Asking as · {Fan | Race Engineer}".
- Messages:
  - the user's turn is right-aligned, with `bg-accent/18` on `bg-card`;
  - the answer is plain text, with a hairline rule between turns and no bubble;
  - example questions are `bg-panel` chips above the composer;
  - the composer is a `bg-card` field with a hairline and an orange send button with dark text.
- `AskAboutThis`: a small text button with the orb icon in `text-accent-ink`.
- `AssistantPage` keeps its layout and behaviour (Behind this answer in a sticky 420 px column from xl). It is wrapped in
  `Section title="Ask about the race"`, followed by `Section title="What the assistant can use"`.
- No file under `src/` uses `glass`, `glass-panel` or `glass-bubble` afterwards.

- [ ] **Step 1: Add to `AssistantPanel.test.tsx`:** with no turns, `getAllByRole("img", { name: "F1 Buddy" })` has
  length ≥ 2 (header and stage), and the stage element's class contains `dark:bg-none`. Add to `AssistantPage.test.tsx`:
  the "Ask about the race" heading is level 2.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the full suite (`AssistantPanel`, `AssistantPage`, `BehindThisAnswer`, `AskAboutThis` and
  `assistantState` must stay green), typecheck and lint. Then `grep -rn "glass" src` should return nothing. Expected:
  PASS.

### Task 12: Demo-ready checkpoint

**Skills:** `run`, `superpowers:verification-before-completion`, `superpowers:requesting-code-review`.

- [ ] **Step 1:** `npm run build`. Expected: success, no type errors.
- [ ] **Step 2:** Start the app with the `run` skill against the production API (`VITE_API_BASE` as in
  `frontend/README.md`). Screenshot `/` (Fan), `/?persona=engineer` and `/assistant` at 1440 × 800 and 390 × 844, in
  both themes.
- [ ] **Step 3: Density check (spec section 4).** At 1440 × 800 the Overview's first screen shows:
  - the hero;
  - section 01's stat row;
  - the titles and at least the first third of section 01's first card.

  If it fails, reduce the hero and section spacing (spec 7.4 "Density") and re-check.
- [ ] **Step 4:** Request a whole-branch code review. Fix what's real.
- [ ] **Step 5:** Tell the user the app is demo-ready and list the files changed, so they can commit and push (Vercel
  deploys on push).

### Task 13: Driver page as sections

**Files:** Modify `frontend/src/pages/DriverPage.tsx`, `frontend/src/components/driver/DriverSummaryCard.tsx`,
`frontend/tests/DriverPage.test.tsx`.

**Interfaces:** `DriverSummaryCard` renders its figures as a `StatRow` with a 3 px team-colour line on its left edge.
The page is composed of:
- `Section index="01" eyebrow="The driver" title={driver name or "Choose a driver"} compact`: the picker plus the summary;
- `Section index="02" eyebrow="Lap by lap" title="Every lap of the race"`: `LapTimesChart` and `DriverLapsCard`;
- `Section index="03" eyebrow="Stints & analysis" title="How the race was run"`: `DriverStintsCard` and
  `LapAnalysisCard`.

Cell spans stay as today.

- [ ] **Step 1:** Add a test to `DriverPage.test.tsx` for the three level-2 headings in order, with VER chosen.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the full suite, typecheck and lint. Expected: PASS.

### Task 14: Compare page as sections

**Files:** Modify `frontend/src/pages/ComparePage.tsx`, `frontend/src/components/compare/RaceNumbersCard.tsx`,
`frontend/src/components/compare/VsCards.tsx` (look only), `frontend/tests/ComparePage.test.tsx`.

**Interfaces:** The page is composed of:
- `Section index="01" eyebrow="Head to head" title="{A} vs {B}"`: `VsCards`, `HeadToHeadCard`, `RaceNumbersCard`;
- `Section index="02" eyebrow="Rivalries" title="Battles in this race"`: `RivalriesList`;
- `Section index="03" eyebrow="On track" title="Lap against lap"`: Laps compared, Delta, Traces, Segments, Corners.

`RaceNumbersCard` keeps its mirrored two-driver bars in team colours. Its numbers move to light 300 tabular at 20 px,
with hairline rules between metrics. The "choose two drivers" and error states sit inside section 01.

- [ ] **Step 1:** Add a test for the three level-2 headings in order (fixture drivers 3 and 63), and that "Places
  gained" still shows both drivers' values.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the full suite (`raceNumbers` and `rivalries` tests stay green), typecheck and lint. Expected: PASS.

### Task 15: Anomalies and anomaly detail as sections

**Files:** Modify `frontend/src/pages/AnomaliesPage.tsx`, `frontend/src/pages/AnomalyPage.tsx`,
`frontend/src/components/anomalies/AnomalyFilters.tsx` (look only), `frontend/tests/AnomaliesPage.test.tsx`,
`frontend/tests/AnomalyPage.test.tsx`.

**Interfaces:**
- Anomalies is one `Section index="01" eyebrow="Detection" title="What the detector flagged"` with `AnomalyFilters` as
  its `actions` and a `StatRow` holding one `Stat` (value: the list's total count, label "Anomalies"), then
  `AnomalyListCard`.
- Anomaly detail has `Section index="01" title="The anomaly"` (the detail, or the `LockedCard` in Live mode) and
  `Section index="02" title="The segment"`.

- [ ] **Step 1:** Add tests for the level-2 headings on both pages, and the "Anomalies" stat term.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the full suite, typecheck and lint. Expected: PASS.

### Task 16: Replay and Admin as sections; stream strip with rings

**Files:** Modify `frontend/src/pages/ReplayPage.tsx`, `frontend/src/pages/AdminPage.tsx`,
`frontend/src/components/stream/StreamStrip.tsx`, `frontend/src/components/replay/*.tsx` and
`frontend/src/components/admin/*.tsx` (look only), `frontend/tests/StreamStrip.test.tsx`,
`frontend/tests/ReplayPage.test.tsx`, `frontend/tests/AdminPage.test.tsx`.

**Interfaces:**
- `StreamStrip` shows the stages Producer → Kafka → Consumer → Database as a `StatRow`, each stage a `Stat` with its
  real figure. The active stage gets `<SignalRings active={playing} />`; idle means still. Numbers stay exactly as
  today; no invented rates.
- Replay is composed of:
  - `Section index="01" eyebrow="The stream" title="Data as it arrives"`: `StreamStrip`;
  - `Section index="02" title="Replay status"`: `ReplayStatusCard offerStart`;
  - `Section index="03" title="Telemetry"`: `TelemetryCard`.
- Admin is composed of:
  - `Section index="01" title="Replay control"`: login or control;
  - `Section index="02" title="Detection"`;
  - `Section index="03" title="Status"`.

- [ ] **Step 1:** Add to `StreamStrip.test.tsx`: with no run, no element's class contains `motion-safe:animate-`.
  Add level-2 heading tests for both pages.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the full suite (`streamRates` stays green), typecheck and lint. Expected: PASS.

### Task 17: Polish, design review, DESIGN.md

**Skills:** `impeccable` (audit and polish), `impeccable-finish-reviewer` agent, `impeccable-documenter` agent, `run`,
`superpowers:verification-before-completion`, `superpowers:requesting-code-review`.

- [ ] **Step 1:** Dispatch `impeccable-finish-reviewer` with the spec path and screenshots of every page (1440 × 800 and
  390 × 844, both themes) from the `run` skill. It returns an ordered list of material fixes.
- [ ] **Step 2:** Apply the material fixes that stay within the spec. Record any it suggests outside the spec as notes
  for the user, not changes.
- [ ] **Step 3: Keyboard pass.** Tab through the TopNav, both menus, the menu sheet, Ask Buddy (docked and drawer), the
  lap slider and the composer. Everything is reachable, with a visible focus ring and no traps.
- [ ] **Step 4: Reduced motion.** With `prefers-reduced-motion: reduce` emulated, no ring animates.
- [ ] **Step 5:** Re-run the density check (Task 12 Step 3).
- [ ] **Step 6:** Dispatch `impeccable-documenter` to write `DESIGN.md` at `frontend/DESIGN.md` from the shipped build.
- [ ] **Step 7:** `npm run typecheck && npm run lint && npx vitest run && npm run build`. All pass. Then try
  `graphify update .` from the repo root (report it if it can't run).
- [ ] **Step 8:** Request a whole-branch code review, fix what's real, then report the changed files to the user so
  they can commit.
