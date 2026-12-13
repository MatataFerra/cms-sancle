# Season Summary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show season occupancy and season net next to the monthly figures on the calendar, with the season window (months) set per property in settings.

**Architecture:** `monthlyFinance` becomes a thin wrapper over a new date-range `periodFinance`. A pure `seasonFor(month, window)` resolves the season containing the viewed month. Two integer columns on `property` store the window; the calendar computes the season figures client-side from the property data it already has (all bookings, expenses and payments are loaded).

**Tech Stack:** Next 16, TypeScript strict, Zod, Drizzle + Neon Postgres, Vitest, Tailwind v4.

**Spec:** `docs/superpowers/specs/2026-12-13-season-summary-design.md`

## Global Constraints

- Default window: **November (11) → March (3)**. Months are integers 1–12; the window may wrap the year; `start === end` is a one-month season.
- Labels: `Temporada 26/27` when the window wraps the year (two-digit start/end years), `Temporada 2027` otherwise.
- Season figures use the same rules as the month: collected income prorated by night, expenses not charged to the guest by date, occupancy = guest nights / season days (owner use excluded).
- Admins (`finance:view` false) see season occupancy, never season net.
- No season line in months outside the window.
- Code in English, UI copy Rioplatense Spanish; semantic Tailwind tokens only; tests in `__tests__/`; Conventional Commits; run `pnpm check` before each commit.
- `src/domain/season.ts` and `finance.ts` must not import zod (client bundle rule).

## Review Focus

- **Wrapping window, viewed month in the new year** (Jan 2027 with Nov→Mar): must resolve to season 26/27 starting 2026-11-01, not 27/28. → Task 2 test.
- **Stay crossing the season edge** (check-in 28/10, check-out 3/11): only nights from 1/11 count toward season income and occupancy. → Task 1 test.
- **Non-wrapping window** (Jan→Mar) and **one-month window** (Dec→Dec): label `Temporada 2027` / `Temporada 2026`, correct day counts. → Task 2 tests.
- **Leap year February** inside a season (Nov 2027 → Mar 2028 = 30+31+31+29+31 = 152 days). → Task 2 test.
- **Spec §8 January 2027 acceptance numbers** must still hold after the refactor. → Task 1 (existing tests unchanged).

---

### Task 1: Date-range finance

**Files:**
- Modify: `src/domain/finance.ts`
- Test: `src/domain/__tests__/finance.test.ts`

**Interfaces:**
- Produces:
  - `type PeriodFinance` = today's `MonthlyFinance` fields with `daysInMonth` renamed to `days`.
  - `periodFinance(bookings: readonly Booking[], expenses: readonly Expense[], payments: readonly Payment[], range: { start: PlainDate; end: PlainDate }): PeriodFinance` — `end` is exclusive.
  - `monthlyFinance(...)` keeps its signature and returns `PeriodFinance` (delegates with `monthBounds(month)`); `MonthlyFinance` stays exported as an alias of `PeriodFinance`.

- [ ] **Step 1: Write failing tests** in `finance.test.ts`, new `describe("periodFinance")`:
  - `"equals monthlyFinance for a calendar month"`: `periodFinance(seedBookings, seedExpenses, paidInFull, monthBounds(month("2027-01")))` deep-equals `monthlyFinance(..., month("2027-01"))`.
  - `"prorates a stay crossing the range start"`: one confirmed booking 2026-10-28 → 2026-11-03 (6 nights), nightly 10_000, fully paid; range 2026-11-01 → 2027-04-01. Expect `rentedNights` 2, `income` 20_000, `days` 151, `occupancy` ≈ 2/151.
  - `"counts expenses by date inside the range only"`: expenses dated 2026-10-31 (5_000) and 2026-11-01 (7_000); expect `expenses` 7_000.
  Build fixtures the way the existing tests do (`date()`, seed shapes).
- [ ] **Step 2: Run** `pnpm test src/domain/__tests__/finance.test.ts` → FAIL (`periodFinance` not exported).
- [ ] **Step 3: Implement** `periodFinance` by moving the body of `monthlyFinance` into it: replace `monthBounds`/`isInMonth` with the range (`expense.date >= start && expense.date < end`), `days = daysBetween(start, end)`. `monthlyFinance` becomes a one-liner.
- [ ] **Step 4: Run** the finance tests → all PASS, spec §8 tests untouched.
- [ ] **Step 5: Commit** `refactor(finance): compute figures for any date range`

### Task 2: Season resolution

**Files:**
- Create: `src/domain/season.ts`
- Test: `src/domain/__tests__/season.test.ts`

**Interfaces:**
- Produces:
  - `type SeasonWindow = { startMonth: number; endMonth: number }` (1–12).
  - `const DEFAULT_SEASON_WINDOW: SeasonWindow = { startMonth: 11, endMonth: 3 }`.
  - `type Season = { label: string; start: PlainDate; end: PlainDate; days: number }` (`end` exclusive, so it feeds `periodFinance` directly).
  - `seasonFor(month: YearMonth, window: SeasonWindow): Season | null` — the season containing `month`, or null outside the window.

- [ ] **Step 1: Write failing tests** (`describe("seasonFor")`):
  - Nov→Mar, `2027-01` → `{ label: "Temporada 26/27", start: "2026-11-01", end: "2027-04-01", days: 151 }`.
  - Nov→Mar, `2026-11` → same season as above.
  - Nov→Mar, `2026-07` → `null`; `2027-04` → `null`.
  - Nov→Mar, `2028-02` → start `2027-11-01`, end `2028-04-01`, days 152.
  - Jan→Mar, `2027-02` → `{ label: "Temporada 2027", start: "2027-01-01", end: "2027-04-01", days: 90 }`.
  - Dec→Dec, `2026-12` → label `Temporada 2026`, days 31; `2027-01` → `null`.
- [ ] **Step 2: Run** `pnpm test src/domain/__tests__/season.test.ts` → FAIL.
- [ ] **Step 3: Implement** in `season.ts` (imports only `@/lib/dates`). Wraps when `startMonth > endMonth`; in a wrapping window, months `>= startMonth` start that year, months `<= endMonth` started the year before. `end` = first day of the month after `endMonth`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(season): resolve the season of a month`

### Task 3: Season window setting

**Files:**
- Modify: `src/db/schema.ts` (property table + check), `src/domain/model.ts` (`propertySchema`), `src/data/server/mappers.ts` (`toProperty`), `src/domain/property-settings.ts` (`PropertySettings`, `DEFAULT_PROPERTY_SETTINGS`), `src/domain/property.ts` (`propertySettingsSchema`), `src/features/property/property-settings-screen.tsx`
- Create: `drizzle/0014_season-window.sql` (generated)
- Docs: `docs/GLOSSARY.md`, `docs/DECISIONS.md`
- Test: `src/domain/__tests__/property.test.ts` (or wherever `propertySettingsSchema` is tested; else add there)

**Interfaces:**
- Consumes: `DEFAULT_SEASON_WINDOW`, `SeasonWindow` (Task 2).
- Produces: `Property.seasonStartMonth: number`, `Property.seasonEndMonth: number`.

- [ ] **Step 1: Write failing test**: `propertySettingsSchema.partial()` accepts `{ seasonStartMonth: 11, seasonEndMonth: 3 }` and rejects `seasonStartMonth: 0` and `13` with a Spanish message.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement the data path**:
  - Schema columns `seasonStartMonth: integer("season_start_month").notNull().default(11)`, `seasonEndMonth: integer("season_end_month").notNull().default(3)`, plus `check("property_season", ... between 1 and 12 for both)`.
  - `pnpm db:generate --name season-window`; check the SQL adds both columns with defaults and the check.
  - Add both fields to `propertySchema` (`z.int().min(1).max(12)`), `toProperty`, `PropertySettings` and `DEFAULT_PROPERTY_SETTINGS` (from `DEFAULT_SEASON_WINDOW`), and `propertySettingsSchema` (message: `"Elegí un mes válido."`). `updatePropertySettingsAction` needs no change.
  - Fix any other `Property` literal `pnpm typecheck` flags (seeds spread `DEFAULT_PROPERTY_SETTINGS`, so they should pass).
- [ ] **Step 4: Settings UI**: new `SeasonSection` after `StaysSection`, id `temporada`, label `Temporada` in `SECTIONS`. Copy: title `Temporada`, description `Los meses de la temporada alta. El calendario suma la ocupación y el neto de la temporada además de los del mes.` Two `Field`s, `Desde` and `Hasta`, each a `Select` of the 12 months (Spanish names, capitalized, value 1–12), saving `{ seasonStartMonth, seasonEndMonth }` through `useSaveSettings`, with `FormError` and `SaveRow` like `StaysSection`.
- [ ] **Step 5: Docs**: glossary row `| Temporada | season, `SeasonWindow` | Recurring month window per property; default Nov → Mar |`; a short `## Season summary` entry in `DECISIONS.md` (window per property, not per-year seasons; derived from the viewed month; archiving properties noted as later, archive instead of delete).
- [ ] **Step 6: Migrate and verify**: `pnpm db:migrate` (dev branch), `pnpm check` → PASS. In `pnpm dev`, change the window in Ajustes, reload, and check that it persisted.
- [ ] **Step 7: Commit** `feat(settings): choose the season months of a property` (include the migration and its `meta/` files).

### Task 4: Season lines on the calendar cards

**Files:**
- Modify: `src/features/calendar/calendar-screen.tsx`, `src/features/calendar/summary-cards.tsx`

**Interfaces:**
- Consumes: `periodFinance` (Task 1), `seasonFor` (Task 2), `property.seasonStartMonth/EndMonth` (Task 3).
- Produces: `SummaryCards` prop `season: { label: string; finance: PeriodFinance } | null`.

- [ ] **Step 1: Wire it up** in `CalendarContent`: `const seasonWindow = { startMonth: property.seasonStartMonth, endMonth: property.seasonEndMonth }` (not `window`, which shadows the global), `const season = seasonFor(month, seasonWindow)`, and when non-null `periodFinance(bookings, data.expenses, data.payments, season)`. Pass `season` to `SummaryCards`.
- [ ] **Step 2: Render** when `season` is non-null:
  - Ocupación card, below the tide bar, `text-[13px] text-on-inverse-muted`: `{label} · {pct}% ({rentedNights}/{days})`.
  - Neto card (already gated by `showFinance`), last line, `text-[13px] text-net-fg`: `{label} · {money.signed(net)} neto`.
  - Change `MonthlyFinance` imports to `PeriodFinance`.
- [ ] **Step 3: Verify in the browser** (`pnpm dev`, seeded property; drive it with the run skill or Playwright):
  - `?mes=2027-01` shows `Temporada 26/27` on both cards.
  - `?mes=2026-07` shows no season line.
  - As an admin, the Ocupación line shows and the Neto card doesn't.
  - Dark mode stays legible, and at 375px width nothing overflows.
- [ ] **Step 4: Run** `pnpm check` → PASS.
- [ ] **Step 5: Commit** `feat(calendar): show season occupancy and net next to the month`
