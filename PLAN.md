# CubeTimer — Build Plan

## Context

- Stack: Expo + Expo Router + TypeScript + Nativewind v5
- UI: react-native-reusables (RNR) — components already scaffolded in `components/ui/*`
- State: Zustand + react-native-mmkv (persistence)
- Local-only app: no auth, no network calls, no account state. Do not add fetch/axios anywhere.
- Existing tree: app/, components/ui/*, lib/theme.ts, lib/utils.ts

## Step 0 — Install dependencies

bun add zustand react-native-mmkv
Note: react-native-mmkv requires a dev build (not Expo Go). Run `npx expo prebuild` then `expo run:android`, or use an EAS dev build.
Do NOT add uuid, react-native-get-random-values, dayjs, date-fns, or immer — unnecessary for this app's scope (see Step 1 and Step 5 notes on why).

## Step 1 — Core logic (no UI dependencies)

Create:

- lib/id.ts — zero-dependency ID generator:

```typescript
export function generateId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}
```

- lib/scrambler/threeByThree.ts — random-move 3x3 scramble generator (20 moves, no same-face repeats, no same-axis-opposite immediately after)
- lib/stats/average.ts — Solve/Penalty types, adjustedTime(), bestSingle(), calculateAverage() (WCA trimmed ao5/ao12: drop best/worst 1 for n=5, drop ceil(5%) for n≥12, DNF rules), formatTime()
- lib/timer/useTimerEngine.ts — hook with phases idle→holding→ready→inspecting→running→stopped. Elapsed time MUST be computed from performance.now() deltas captured at press/release, never from counting animation-frame ticks (JS thread hitches cause drift with tick-counting).

## Step 2 — Persistence layer

Create:

- store/mmkvStorage.ts — MMKV instance + Zustand `StateStorage` adapter
- store/useSolveStore.ts — Zustand store: solves[], addSolve, setPenalty, deleteSolve, solvesForSession — persisted via MMKV, IDs via lib/id.ts
- store/useSessionStore.ts — sessions[], activeSessionId, createSession, renameSession, deleteSession, setActiveSession, updateSessionSettings — persisted via MMKV. Default session: "3x3 Practice", 3x3, inspection on/15s.
- Keep both stores flat (plain arrays/objects) — no immer middleware needed for this state shape.

## Step 3 — Routing

Update app/ to:

- app/index.tsx — Home/Timer screen
- app/history.tsx — Solve history screen
- app/settings.tsx — Settings screen
  Use Expo Router Stack navigation (already set up in app/_layout.tsx) with header buttons for nav, not a swipe pager.

## Step 4 — Home screen (app/index.tsx)

- Header: session name (tap → DropdownMenu to switch/create session), gear Icon Button → router.push('/settings')
- ScrambleBar: Card containing scramble text (font-mono), tap to regenerate
- Timer: custom Pressable component (RNR has no timer primitive) using useTimerEngine. Color states: idle=text-primary, holding=warn/yellow, ready+running=accent/green. Show Badge for +2/DNF during inspection overage.
- StatsBar: Card with three Text stats (best / ao5 / ao12) split by vertical Separator, computed live from useSolveStore filtered by active session

## Step 5 — History screen (app/history.tsx)

- Select at top to filter by session
- FlatList of solve rows, each a Card showing time (formatTime), scramble preview, penalty Badge, timestamp formatted with built-in `Intl.DateTimeFormat` (no date library needed)
- Tap row → Dialog with full detail: full scramble, ToggleGroup for penalty (none/+2/DNF), Textarea for notes
- Long-press row → ContextMenu (+2 / DNF / Delete)
- Delete confirmation → nested AlertDialog

## Step 6 — Settings screen (app/settings.tsx)

- Accordion with 3 sections:
  1. Timer — Switch (inspection on/off) + Input (inspection seconds, hold delay ms) + Switch (sound)
  2. Session — Input (rename), Select (puzzle type), destructive Button + AlertDialog (delete session)
  3. Appearance — RadioGroup (dark/light/system), wired to existing lib/theme.ts
- No account/auth section — out of scope entirely for this app.

## Step 7 — Wire it all together

- Confirm scramble regenerates after each solve completion
- Confirm stats recompute reactively when solves change
- Confirm settings changes (inspection toggle, hold delay) immediately affect the Home timer via session.settings
- Only import the specific RNR components each screen uses — RNR is copy-in (files live in components/ui/*, not a package import), so unused ones simply don't get touched, no tree-shaking work required

## Step 8 — Animation & smoothness pass

Principle: every animation is a feedback signal, not decoration. If it doesn't
communicate a state change, cut it. Everything runs on the UI thread via
react-native-reanimated (already installed) — never the legacy Animated API,
never JS-thread interval-driven animation, since the timer's own accuracy
depends on the JS thread staying free. Reuse two motion primitives everywhere
rather than inventing new ones per feature: a 150ms high-damping `withSpring`
pulse, and a 120–150ms `withTiming` fade.

- **Timer press feedback** (highest priority — felt on every solve):
  - `holding`: color eases red→yellow over the hold-delay window via `withTiming`,
    driven by the phase change
  - `ready`: instant snap to accent green — no ease, readiness must feel immediate
  - On stop: digits do one `withSpring` scale pulse (1 → 1.04 → 1), 150ms, high
    damping, no bounce/overshoot
  - No haptics by default; optional `expo-haptics` light impact on ready→running
    only, behind a settings toggle, off by default — skip entirely if not wanted
- **Inspection countdown**: numbers change by discrete replacement, no rolling/odometer
  digit animation. At the +2/DNF threshold: Badge fades in via `withTiming(opacity, 120ms)`,
  no scale/bounce
- **New personal best**: single `withSpring` scale on the stat number only (same
  150ms/high-damping curve as timer stop). No confetti, color flash, or sound by default
- **Screen transitions**: use Expo Router's native Stack default — don't override with
  custom transitions on a 3-screen app
- **History list**: new solve enters via `entering={FadeIn.duration(150)}`, deletion via
  `exiting={FadeOut.duration(100)}` — no slide-in/out
- **Dialogs/Sheets/Popovers/ContextMenu**: use RNR's built-in animations as-is; don't
  layer extra motion on top
- **Explicitly do not animate**: stats bar number changes (instant, no count-up),
  Settings Accordion expand/collapse (RNR default only), scramble text regenerating
  (instant swap)
- **Performance guardrail**: verify via Reanimated's perf monitor that running-state
  digit updates never cause a JS-thread frame drop — useTimerEngine's RAF loop must
  stay decoupled from any Reanimated shared values used elsewhere. Keep every
  `withTiming`/`withSpring` duration ≤200ms except the hold-delay color ease (tied to
  the configurable hold delay, default 300ms)

## Step 9 — Final polish

- Empty states (no solves yet) in History
- Verify dark/light theme applies correctly across all custom (non-RNR) components,
  including the Timer touch surface
- Confirm zero network calls anywhere in the codebase (no fetch/axios imports)

## Final dependency list

| Package                   | Why                                                     |
| ------------------------- | ------------------------------------------------------- |
| `zustand`                 | State management, ~1kb                                  |
| `react-native-mmkv`       | Fast local persistence (dev-build required, no Expo Go) |
| `react-native-reanimated` | Already in scaffold — UI-thread animations              |
| everything else           | Already present from `rn-new --nativewind` + RNR        |

Net-new dependency: **one** (`react-native-mmkv`).

## Acceptance criteria

- [ ] Hold timer to start, releases into inspection (if enabled) then running, tap to stop
- [ ] Elapsed/inspection time never drifts under load (uses performance.now(), not tick count)
- [ ] Solve saves to active session with correct scramble attached
- [ ] ao5/ao12 match WCA trimmed-average rules including DNF handling
- [ ] Sessions can be created, renamed, deleted, switched
- [ ] Settings persist across app restarts (MMKV)
- [ ] All UI uses RNR components from components/ui/*, no ad-hoc styled primitives except the Timer touch surface
- [ ] Timer press feedback, PB pulse, and list enter/exit animations run on the UI thread with no JS-thread frame drops during active timing
- [ ] Zero network/auth code anywhere in the app
