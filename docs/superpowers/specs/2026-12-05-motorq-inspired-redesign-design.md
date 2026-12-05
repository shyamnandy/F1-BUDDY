# Motorq-inspired redesign: a reinvented F1 Buddy UI (design)

Date: 2026-12-05. Status: approved by the user 2026-12-05.

## 1. Intent

F1 Buddy is the showcase for the user's Motorq interview (11 or 12 Dec 2026): one race (2026 Baku Grand Prix)
played back through a real streaming pipeline, analysed, and interpreted by an AI assistant. The user wants it to
look like a **dashboard and AI assistant product that a frontend engineer at Motorq built**: the same clean,
organised, calm design language as motorq.com, with "a small resemblance" allowed. They asked for the UI to feel
**completely reinvented**, not reskinned.

The user studied motorq.com (screenshots of the home page, the OEM Connectivity page and the research-report page).
What the site does, and what we take from it:

| motorq.com | What F1 Buddy takes |
|---|---|
| Warm off-white canvas, large rounded beige section panels, one dark-brown block for contrast | Cream canvas, rounded section panels, one espresso "contrast panel" per page at most |
| One soft orange, used sparingly: buttons, dots, deltas | One soft orange accent with the same restraint |
| One geometric sans; huge **light-weight** headlines, small 13–14 px body; almost nothing bold | Manrope; hierarchy by size, weights 300–500 |
| Small uppercase "eyebrow" labels with a glowing orange dot ("● OEM CONNECTIVITY") | Eyebrows on the hero, every section and the live state |
| Big light stat numerals with a hairline rule above and a small caption under (78%, 25+, 500K+) | Stat rows replace boxed KPI tiles |
| White floating data chips with icon, label and an orange delta ("↑ +73%") | Delta chips on stats, charts and the running order |
| Thin concentric arcs (signal rings) as decoration | Signal rings around the live-replay pulse: the stream made visible |
| Numbered steps in an orange square ("01 Start at the source") | Numbered sections (01, 02, 03) on every page |
| Top navigation with two-column dropdown menus and small uppercase group labels; orange CTA on the right | Top nav replaces the left sidebar; orange "Ask Buddy" button on the right |

## 2. Goals

1. A new frame: top navigation bar (logo, page links with dropdown menus, persona switch, theme button, orange
   "Ask Buddy" button) replacing the left sidebar.
2. A **live hero band** on every page replacing the race masthead: eyebrow, a one-sentence headline that rewrites
   itself as the race moves, a stat row (clock, lap, track status, weather), the lap scrubber as a thin line.
3. Every page rebuilt as **numbered sections** (rounded warm panels with eyebrow, light heading, one-line lede) instead
   of a grid of equal bordered cards.
4. New visual system: warm "Paper" light theme as the default, warm "Espresso" dark theme kept; Manrope; soft orange
   accent; stat rows, delta chips, signal rings, contrast panel.
5. The assistant restyled to match (cream panel, espresso header, orange orb), still docked on the right from xl
   because the AI is the selling point.
6. Demo-ready after the first two steps of work (shell, hero, Overview, assistant) so the interview is safe even if
   later pages slip.

## 3. Non-goals

- New backend endpoints or data. Everything shown already comes from the existing API; the hero headline is computed
  in the browser from `RaceState`.
- New features or analysis. Same cards, same data, same behaviour (Live mode, Ask about this, Behind this answer,
  admin replay control); only structure and look change.
- A marketing site or landing page. This stays a dashboard; motorq.com is a marketing site, so we take its language
  (type, colour, labels, stats, panels), not its long-scroll marketing layout.
- Mobile-first design. Small screens keep working (menu sheet, assistant drawer/sheet); judged on a 1440 px laptop.

## 4. Anti-goals (failure even if it works)

- **Impersonating Motorq.** No Motorq name, logo, wording, photos or product names (no "Fuse"). The orange is a
  similar soft orange, not a brand-matched copy of theirs. Our logo stays our chrome car.
- **Lying about live.** The eyebrow says "LIVE REPLAY", never "LIVE" alone (the previous redesign's honesty rule).
  Signal rings pulse only while a replay is actually playing and on screen; idle means still.
- **Leaking the future in Live mode.** The hero headline uses only the state at the current cut lap. It never says
  who wins unless the cut lap is the final lap.
- **Losing density.** Sections must not turn the dashboard into a slow scroll. Test: in a 1440 × 800 browser viewport
  (a laptop window), the Overview's first screen shows the hero band, section 01's stat row, and the titles plus at
  least the first third of section 01's first card (running order or chart). If the sizes in 7.1 can't meet this, the
  hero and section spacing give way (7.4 "Density"), not the rule.
- **Breaking what works today:** links keep their query string; the lap slider; Ask about this; the full-page
  assistant; admin replay control; light and dark themes; the WCAG contrast rules recorded in `index.css`.

## 5. Constraints

- Deadline: the interview on 11 or 12 Dec 2026; today is 5 Dec. About 5 working days.
- Frontend stack stays: React 19 + Vite + Tailwind v4 (tokens in `frontend/src/index.css` under `@theme inline`),
  Recharts, React Query, React Router. No new UI library. One new web font (Manrope, Google Fonts, same loading pattern
  as Barlow Condensed in `frontend/index.html`).
- $0 hosting; the frontend is on Vercel. Render backend cold start (~45 s) is unchanged; the waking banner stays.
- 56 frontend test files (Vitest + Testing Library). They stay green; tests that check removed structure (sidebar,
  masthead layout, theme default) are updated to the new structure, not deleted without a replacement.
- WCAG AA: 4.5:1 for text, 3:1 for UI parts and chart marks against their surface. Every new token pair gets its ratio
  written next to it in `index.css`, as today.
- The user commits and pushes everything. Nothing is committed for them.

## 6. Approaches considered

1. **Reskin only:** new tokens, font and shared components; pages keep their grid. About 2 days. Rejected: the user
   asked for the UI to feel completely reinvented.
2. **Reskin plus re-arranging the key screens:** reskin everywhere, new structure on Overview and the assistant only.
   About 4 days. Rejected for the same reason: Driver, Compare, Anomalies would still feel like the old app.
3. **Full reinvention of structure and look on every page (picked).** Top nav, live hero band, numbered sections on
   every page, new visual system. About 5 days, ordered so the app is demo-ready after day 2.
4. **New design system built first, then migrating page by page:** cleanest, but too slow for the deadline. Dropped.

Theme: the user picked **A, warm cream light as the default with dark kept as warm espresso**, over light-only.

## 7. Design

### 7.1 Visual system (`frontend/src/index.css`)

**Tokens.** Keep the token names the app already uses (`--bg`, `--fg`, `--muted`, `--line`, `--card`, `--accent`,
`--accent-ink`, `--accent-fill`, status colours, tyre colours, `--heat`, `--trace-tools`) so components keep working,
and add:
`--panel` (section panel), `--panel-line`, `--contrast-bg`, `--contrast-fg`, `--contrast-muted`, `--chip` (delta chip
surface), `--ring` (signal-ring stroke).

Starting values (the builder tunes each to pass its contrast target and records the ratio beside it):

| Token | Paper (light, default) | Espresso (dark) |
|---|---|---|
| `--bg` canvas | `#F3EFEA` | `#17120F` |
| `--panel` section panel | `#EAE3DA` (may be a soft vertical gradient to `#E4DCD1`) | `#211A16` |
| `--card` inner surface | `#FBF9F6` | `#2A221C` |
| `--fg` | `#1E1B18` | `#F1EBE4` |
| `--muted` | `#6B635B` (≥ 4.5:1 on `--panel`) | `#A89C90` |
| `--line` hairlines | `#D8CFC4` | `#3A3029` |
| `--accent` fill (buttons, dots, rings) | `#F2955A`, with **dark text** on it like motorq.com | `#F2955A` |
| `--accent-ink` (orange text) | about `#A8501E` (≥ 4.5:1 on `--bg`, `--panel`, `--card`) | about `#F5A673` |
| `--contrast-bg` | `#3A2A20` → `#271C16` gradient | `#3F2E23` → `#2E2119` (lighter than the dark canvas so it still stands out) |
| `--contrast-fg` / `--contrast-muted` | `#F3EFEA` / `#CDBFB2` | same |

Status colours (green, amber, red) are re-tuned warmer only as far as contrast allows; tyre colours and team colours
do not change (they are domain data).

**Remove:** the red/blue ambient glow on `body`, `glass-panel`, `glass-bubble` and `.glass` (floating surfaces become
solid `--card` with a soft warm shadow), `spark-orb` is rebuilt in orange. Hidden scrollbars stay.

**Type.** Manrope everywhere (`--font-sans`); `--font-display` is removed and its two users move to the scale below.
Numbers use tabular figures (`.tabular` stays).

| Role | Size / weight / tracking |
|---|---|
| Hero headline | `clamp(30px, 3vw, 44px)`, 300, −0.02em, line-height 1.08 |
| Section heading | 30 px, 300, −0.015em |
| Stat numeral | 40–44 px, 300, tabular |
| Race clock (hero) | 40 px, 300, tabular |
| Card title | 16 px, 500 |
| Body | 14 px, 400; small 13 px |
| Eyebrow | 11.5 px, 500, uppercase, +0.08em |

No weight above 600 anywhere; 600 only for a word that must stand out inside body text.

**Radii and spacing.** Section panels 24 px radius, 32 px padding at desktop (20 px on phones). Inner cards 16 px.
Buttons and chips 8 px (the orange buttons are rectangles with soft corners, not pills). 8 px spacing grid. Content max
width 1440 px, centred.

**Theme default.** Link (`?theme=`) wins, then the remembered choice, then **light** (the page no longer follows the
device's dark preference). The pre-paint script in `index.html` and `useTheme` in `state/preferences.tsx` change
together.

### 7.2 New shared components (`frontend/src/components/ui/`)

- **`Eyebrow`**: dot plus uppercase label. Props: `children`, `tone` (`accent` | `muted` | `live`). `live` gets the
  pulsing dot with signal rings (below); otherwise the dot is static, with a soft orange halo like motorq.com's.
- **`Section`**: the numbered panel every page is built from. Props: `index` ("01"), `eyebrow`, `title`, `lede`
  (one line), `actions`, `children`, `tone` (`panel` | `contrast`), `layout` (`stacked`: heading row above the content;
  `side`: heading column on the left, content on the right, from 64rem of width). The number sits in a small orange
  square badge, like motorq.com's "01". Renders `<section aria-labelledby>`. The children keep using the 12-column
  `Cell` grid inside the section.
- **`StatRow` / `Stat`**: hairline rule above, big light numeral, small caption under, optional `DeltaChip` beside the
  numeral. Replaces `KpiTile` (all users move; `KpiTile` is deleted). 2–5 stats per row, wrapping on narrow widths.
- **`DeltaChip`**: small `--chip` surface with a hairline border and soft shadow: optional icon, label, and a delta with
  an arrow. Direction colours: improving uses `--accent-ink`, worsening `--red`; the arrow and the sign carry the
  meaning too (not colour alone). Used in stat rows, the running order (positions gained/lost) and as chart callouts.
- **`SignalRings`**: decorative SVG of 3–4 thin concentric arcs in `--ring`, `aria-hidden`. Animates outward (slow, 2.4
  s loop) only when its `active` prop is true and the user hasn't asked for reduced motion; otherwise static.
- **`ContrastPanel`**: `Section` with `tone="contrast"`: espresso gradient, `--contrast-fg` text, orange CTA. At most
  one per page.

**Restyled, same API (so pages don't break):** `Card` (no border, `--card` surface on the panel, 16 px title weight
500, subtitle muted 13 px), `Badge`, `SeverityBadge`, `SegmentedControl` (cream track, white "on" segment, hairline),
`Select` (solid card popover), `Skeleton` (warm shimmer), `EmptyState`, `ErrorState`, `LockedCard`, `WakingBanner`,
`HistoricalReplayBadge`, `ChartTable`.

### 7.3 Frame (`AppShell`, new `TopNav`, `Sidebar` removed)

```
┌───────────────────────────────────────────────────────────────────────────────────────┐
│ [car] F1 Buddy    Overview  Analysis ▾  Pipeline ▾  Assistant     Fan|Engineer ◐ [Ask Buddy] │ ← TopNav, sticky
├───────────────────────────────────────────────────────────────────────────┬───────────┤
│  hero band (7.4)                                                          │ assistant │
│  section 01 …                                                             │ docked    │
│  section 02 …                                                             │ from xl   │
└───────────────────────────────────────────────────────────────────────────┴───────────┘
```

- **TopNav** (new `components/layout/TopNav.tsx`): sticky, 64 px tall, `--bg` at 92% with a hairline bottom border once
  the page has scrolled. Left: the chrome car mark (`F1Logo`, unchanged) and "F1 Buddy" in Manrope 500. Centre: links.
  Right: persona switch (Fan / Race Engineer), theme button, and the orange **Ask Buddy** button (dark text on
  `--accent`). From xl, where the assistant is docked and always visible, Ask Buddy focuses the question box instead of
  opening a drawer.
- **Navigation groups** (`nav.ts` gains a `group` field; links keep the query string as today):
  - **Overview** (direct link)
  - **Analysis ▾**: Driver, Compare, Anomalies
  - **Pipeline ▾**: Replay, Admin
  - **Assistant** (direct link to the full page)
- **Dropdown menus**: a solid `--card` popover with a soft shadow, a small uppercase group label, and each link with
  its existing `subtitle` from `nav.ts` as a muted second line. The Analysis menu has a third column: a small live
  tile (current lap, leader, track status) from the dashboard state already loaded, standing in for motorq.com's photo
  slot. Menus open on click and on hover with a short delay, close on Escape and outside click, are keyboard operable
  (arrow keys move between links), and mark the current page.
- **Below lg**: the links collapse into a menu button that opens a full-height sheet with the same groups (reuses the
  sidebar's drawer behaviour: focus trap, Escape, `inert` page behind). Below xl the assistant stays a drawer/sheet
  opened by Ask Buddy, as today.
- **Grid**: `AppShell` drops the 72 px sidebar column: `minmax(0,1fr)` alone, or `minmax(0,1fr) 400px` with the docked
  assistant from xl. The middle column keeps its container query (`@container`) so `Cell` spans still follow its
  width. Removed: `Sidebar.tsx`, `RailTip.tsx`; `icons.tsx` keeps only the icons still used.
- The page title moves into each page's first section heading; `<h1>` stays for screen readers and `document.title`
  stays as today.

### 7.4 Live hero band (replaces `RaceStrip` + the old `Header` corner)

On every page, under the TopNav, set straight on the canvas (no panel):

```
● LIVE REPLAY · BAKU CITY CIRCUIT · 26 SEP 2026                 [Live | Full race]  status chip
Verstappen leads Norris by 2.4 s                                  ◎ signal rings (decorative)
─────────── ─────────── ─────────── ──────────────────
1:12:45      34 / 51      ▌Green flag   Air 26 °C · Track 43 °C · Dry
race clock   lap          track status  weather
──────────────────●──────────────────────────  lap scrubber (LapSlider, restyled)
```

- **Eyebrow**: "LIVE REPLAY" while a run is playing and followed (pulsing dot plus `SignalRings active`), "REPLAY ·
  PAUSED" or "FULL RACE" otherwise (static dot); then the circuit and the date.
- **Headline**: a pure function `raceHeadline(state, drivers)` in `utils/` (unit-tested) using only the state at the
  current lap:
  - no state or lap 0: "Lights out in Baku" (before the start) / "Waiting for the first lap";
  - SC / VSC / red flag: "Safety Car — {leader} leads the field" (and the VSC / red flag equivalents);
  - final lap reached (chequered): "{leader} wins in Baku";
  - otherwise with P2's gap < 1.0 s: "{leader} and {p2} split by {gap} s"; else "{leader} leads {p2} by {gap} s";
  - lapped or missing gaps: "{leader} leads on lap {lap}".
  Names are the driver's last name from `useDrivers` (from `full_name`), else the acronym. The headline is an `aria-live
  ="polite"` region, updated at most once per lap so screen readers aren't flooded.
- **Stat row**: race clock (ticking as today via `useRaceClock`), lap of total, track status (status-coloured bar plus
  words; latest race-control message as a muted line under it), weather readings. Same data as today's `RaceStrip`.
- **Right side**: the Live / Full race switch (`ViewSwitch`) and the `StatusChip`, both restyled.
- **Lap scrubber**: `LapSlider` keeps its behaviour (periods, follow replay, max lap in Live mode) and becomes a thin
  2 px line with an orange thumb; SC/VSC periods are soft amber segments on the line.
- The waking banner and the error state stay where they are today, under the hero.
- The hero is the same on every page, the full-page assistant included (it needs the slider, the Live / Full race
  switch and the status chip as today).
- **Density** (serves the anti-goal in 4): from 80rem of column width the headline and the stat row sit side by side
  (headline left, stats right) so the hero is about 200 px tall; below that they stack. Section 01 on Overview uses a
  compact heading (eyebrow and title on one line, no lede) so its stat row and cards start high. Target: content of
  section 01 begins within about 420 px of the viewport top at 1440 × 800.

### 7.5 Pages as numbered sections

Each page is a stack of `Section`s; inside a section, cards keep using `Cell` spans. Gap between sections 24 px. The
section headings below are the starting copy; the builder may tighten the wording.

**Overview, Fan persona**
- 01 THE RACE NOW, "Where everyone stands": `StatRow` (gap P1–P2, fastest lap so far with its driver, pit stops so far,
  cars retired, each from `RaceState`), then Running order (with `DeltaChip` for places gained/lost **since the end of
  lap 1**, labelled that way, the same basis as Compare's "Places gained"; the API has no starting grid) beside the
  Gap chart.
- 02 HOW IT UNFOLDED: Position chart (full width) with chart callout chips (7.6), then Race story beside Highlights
  and Result.
- 03 STRATEGY: Tyre strategy, Teammate battles, Sector heat map.
- Contrast panel, eyebrow "BUDDY'S READ", heading "What the data says": Takeaways (fan), with an orange "Ask Buddy
  about this race" button that opens/focuses the assistant. In Live mode it shows the existing locked state.

**Overview, Race Engineer persona**
- 01 DATA SUMMARY: `StatRow` from `KpiCard`'s figures (KpiCard becomes the stat row), beside Data trust.
- 02 PACE: Pace table, Speed trace.
- 03 DETECTION: Strongest anomalies, Running order.
- Contrast panel "BUDDY'S READ": Takeaways (engineer).

**Driver**: 01 THE DRIVER (picker plus Driver summary as a stat row with the team-colour accent line), 02 LAP BY LAP
(Lap times chart, Laps table), 03 STINTS & ANALYSIS (Stints, Lap analysis).

**Compare**: 01 HEAD TO HEAD (VS cards, Head-to-head result, This race in numbers: it keeps its mirrored two-driver
bars in team colours, restyled with light tabular numerals and hairline rules, because a one-number `StatRow` would
lose the A-versus-B comparison), 02 RIVALRIES
(rivalries list), 03 ON TRACK (Laps compared, Delta, Traces, Segments, Corners).

**Anomalies**: 01 WHAT THE DETECTOR FLAGGED (filters in the section's actions row, then the list with severity badges;
the count of anomalies as the section's stat). **Anomaly detail**: 01 THE ANOMALY (detail), 02 THE SEGMENT (segment
chart).

**Replay**: 01 THE STREAM (Stream strip, restyled as a stat row of producer → Kafka → consumer → database with signal
rings on the active stage), 02 REPLAY STATUS, 03 TELEMETRY.

**Admin**: 01 REPLAY CONTROL (login or control), 02 DETECTION, 03 STATUS. Admin stays plain: the least time goes here.

**Assistant (full page)**: keeps today's layout and behaviour from `pages/AssistantPage.tsx`. From xl, one `Section`
"Ask about the race" holds the conversation and question box with "Behind this answer" in its sticky 420 px column
beside it (clicking an earlier answer selects it there, as today); below xl the details fold open inside the answer, as
today. "What the assistant can use" follows as its own section. Only the surfaces and type change.

### 7.6 Charts (Recharts)

- Grid lines `--line` at hairline width, horizontal only; axes without lines; tick text 12 px `--muted`.
- Series keep team colours; the highlighted drivers' lines 2 px, others 1.25 px at reduced opacity, as today.
- Tooltips: solid `--card`, hairline border, soft shadow, 13 px.
- **Callout chips**: at most 3 `DeltaChip`s pinned onto a chart for events already in the data (SC/VSC periods from
  the session's periods, the current lap marker, the selected driver's pit stops on the position chart). Never
  invented values. Hidden below 42rem of width; the same facts remain in the chart's table view (`ChartTable`).
- The hard-coded colours (`#151920`, `#a1a1aa`, `#FFFFFF` in charts and `SpeedChart`/`StackedChart`/
  `LapTimesChart`/`emphasis.tsx`) move to tokens so both themes are right.

### 7.7 Assistant panel

- Docked from xl as today (400 px column, full height, own scroll). Surface `--card`; header band in the espresso
  `--contrast-bg` with the chrome car logo (`F1Logo`) and "Race assistant"; the expand and close buttons in
  `--contrast-fg`.
- **The car logo stays in the chat and must blend in (user's request, 2026-12-05).** It keeps both places it has today:
  in the header, and centred in the empty chat before the first question. The render is liquid chrome with a cyan glow
  on a transparent background, made for a dark surface: the espresso header suits it as is. In the empty chat on the
  cream `--card`, it sits on a soft espresso "stage" (a radial gradient of `--contrast-bg` fading to transparent, about
  1.6× the car's width) with a faint warm floor shadow under the wheels, so the chrome and glow read as lit rather than
  pasted on. In the Espresso dark theme no stage is needed. The orange orb is not used in the assistant header; it
  stays only as the small icon on "Ask about this" buttons.
- Framing (persona and context card): a `--panel` tile with an eyebrow ("ASKING AS · FAN").
- Messages: the user's question as an orange-tinted bubble (`--accent` at 18% on `--card`) aligned right; answers as
  plain text on the card with a hairline rule between turns, no bubble, like a report. The "Behind this answer" timing
  bar keeps its colours via tokens.
- Composer: a single `--card` field with a hairline border and the orange send button; example questions as small
  `--panel` chips above it until the first question.
- Glass is removed from every assistant file (`AnswerView`, `AssistantPanel`, `Composer`, `Conversation`, `Framing`,
  `LiveProgress`, `Suggestions`).
- **Ask about this** buttons on cards become a small text button with the orb icon in `--accent-ink`.

### 7.8 Motion

Short and quiet: 150–200 ms ease-out for menus and hovers; number changes on stats cross-fade (no counting animation);
signal rings as in 7.2. Everything respects `prefers-reduced-motion` (the global rule in `index.css` stays).

## 8. Order of work (each step leaves the app deployable)

1. **Visual system**: tokens for both themes, Manrope, theme default, glass and glow removed, shared components
   restyled (`Card`, `SegmentedControl`, `Select`, badges, states), new `Eyebrow`, `Section`, `StatRow`, `DeltaChip`,
   `SignalRings`, `ContrastPanel`; chart colours to tokens.
2. **Frame**: `TopNav` with dropdown menus and the menu sheet, `Sidebar` removed, live hero band with `raceHeadline`.
3. **Overview** (both personas) and **the assistant panel and full page**. → **Demo-ready checkpoint** (target end of
   day 2–3): deploy to Vercel and check the live site on a 1440 px laptop and a phone.
4. **Driver**, **Compare**, **Anomalies** and **Anomaly detail**.
5. **Replay** and **Admin**.
6. **Polish pass**: contrast check of every token pair in both themes, keyboard pass over the nav and menus, chart
   callouts, reduced motion, first-screen density check (anti-goal), `graphify update .`.

## 9. Testing

- Unit tests for `raceHeadline` (each branch, including that a Live-mode cut never yields "wins" before the last lap)
  and for the nav grouping.
- Component tests: `TopNav` (links keep the query string, menu opens with keyboard and closes on Escape, current page
  marked, Ask Buddy opens the drawer below xl and focuses the box from xl), `Section` (heading is the accessible name),
  `StatRow`, `DeltaChip` (sign and arrow, not colour alone), `SignalRings` (static when not active).
- Existing tests: sidebar tests move to `TopNav`; masthead tests move to the hero band; the theme-default test changes
  from "follows the device" to "light unless chosen"; `KpiTile` tests move to `Stat`. Everything else should pass
  unchanged because component APIs and data hooks don't change.
- `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` green before each step is called done.
- Manual: both themes, both personas, Live mode during a running replay (rings pulse, headline updates per lap, no
  future leak), Full race, 1440 px and 390 px widths.

## 10. Left to the builder

- Exact token values within the contrast targets in 7.1, shadows, and the gradient on section panels.
- Exact section copy (eyebrows, headings, ledes) within the structure in 7.5.
- Which icons the dropdown items and chips use (from the existing `icons.tsx` set, or simple new strokes in the same
  style).
- How hover-open delay and pointer-vs-keyboard menu behaviour are implemented, within 7.3's requirements.

## 11. Calls made by Claude (correct any)

- Manrope as the font (free, geometric, close in feel to motorq.com's sans); Barlow Condensed removed.
- Light theme no longer follows the device: light is the default unless the user picks dark.
- Navigation groups: Overview · Analysis (Driver, Compare, Anomalies) · Pipeline (Replay, Admin) · Assistant.
- The button is called "Ask Buddy"; the assistant keeps "Race assistant" as its accessible name.
- The chrome car logo stays unchanged; only the wordmark beside it is new. In the chat it sits on the espresso header
  and, in the empty chat, on an espresso stage so it blends with the cream theme.
- Orange buttons carry dark text (like motorq.com), which also passes contrast where white text on soft orange would
  not.
- The assistant stays docked from xl rather than becoming a pop-over, because the AI is the selling point.
- Density test defined as a 1440 × 800 viewport; the hero headline (max 44 px) and clock (40 px) are smaller than first
  drafted, and the hero goes side by side from 80rem, so the Overview's first card starts on the first screen.
- The full-page assistant keeps "Behind this answer" beside the conversation from xl, and the full hero.
- Compare's "This race in numbers" keeps its mirrored bars (restyled), not a one-number stat row.
- "Places gained" in the running order counts from the end of lap 1 and says so (no grid data in the API).
