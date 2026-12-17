# Record author Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bookings, expenses, payments and documents record who created them, and every member of the property sees the author and the creation date.

**Architecture:** A nullable `created_by` column on the four tables, written only by the Server Actions from the authorized user. The property view gains an `origins` map (record id → author + creation time) next to the existing data, so the domain types (`Booking`, `Expense`…) and the booking save/upsert logic stay untouched. A pure label helper turns an origin into the Spanish copy.

**Tech Stack:** Next.js (App Router, Server Actions), Drizzle + Neon Postgres, Vitest, date-fns.

**Spec:** `docs/superpowers/specs/2026-12-16-record-author-design.md`

## Global Constraints

- Code in English; UI copy in Rioplatense Spanish.
- The author is never read from the client: only from `authorize(...)`'s returned `user.id` (or `getCurrentUser()`).
- Client-imported modules (`src/lib/format.ts`, `src/domain/record-origin.ts`) stay free of zod.
- Tests go in a `__tests__/` folder next to the code.
- "Today" and the creation day are computed in `America/Argentina/Buenos_Aires` (`todayInArgentina`).
- Semantic Tailwind tokens only (`text-ink-3`, `text-ink-4`…), no hex.
- Conventional Commits in English, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Run `pnpm check` before the last commit.

## Review Focus

1. **Editing someone else's booking:** Juan edits a booking Ana created → it still says "Cargada por Ana". `saveBookingAction` upserts; `created_by` must be in `.values(...)` only, never in the `set` of `onConflictDoUpdate`. Checked by hand in Task 1, step 5.
2. **Removed member:** an admin who loaded a record is removed from the property → the record still shows their name (names come from `user`, not `member`). Checked in Task 3, step 4.
3. **Records from before this change:** `created_by` null → date only ("Cargada el 3 dic"), no "por". Tested in Task 2.
4. **Late-night creation:** created at 2026-12-03T01:30Z (22:30 on 12/2 in Argentina) → "2 dic", not "3 dic". Tested in Task 2.
5. **Viewer is the author:** "Cargada por vos" / "Vos · 3 dic". Tested in Task 2.

---

### Task 1: Store the author on create

**Files:**

- Modify: `src/db/schema.ts` (`booking`, `bookingDocument`, `bookingPayment`, `expense`)
- Create: `drizzle/0015_record-author.sql` (generated) + `drizzle/meta/*` updates
- Modify: `src/data/server/actions.ts` (`saveBookingAction`, `confirmDocumentUploadsAction`, `createExpenseAction`)
- Modify: `src/data/server/payment-actions.ts` (the record-payment action at line ~32)

**Interfaces:**

- Produces: column `createdBy: string | null` (`created_by text`, FK `user.id`, `on delete set null`) on `schema.booking`, `schema.bookingDocument`, `schema.bookingPayment`, `schema.expense`.

- [ ] **Step 1:** In `src/db/schema.ts` add to each of the four tables: `createdBy: text("created_by").references(() => user.id, { onDelete: "set null" })`, nullable. Add a one-line comment on the first one: "Who created it (null for records from before 2026-12-16)."
- [ ] **Step 2:** Run `pnpm db:generate --name record-author`. Expected: `drizzle/0015_record-author.sql` with four `ADD COLUMN "created_by" text` plus their foreign keys, and nothing else. Then `pnpm db:migrate` (applies to the local Neon `dev` branch).
- [ ] **Step 3:** Write the author in the actions, taking the id from the `authorize(...)` return value (`{ user, role }`):
  - `saveBookingAction`: `const { user } = await authorize(...)`; insert `.values({ id, propertyId, ...fields, createdBy: user.id })`, keep `set: fields` exactly as it is.
  - `confirmDocumentUploadsAction`: `createdBy: user.id` in each mapped row.
  - `createExpenseAction`: `.values({ propertyId, ...parsed, createdBy: user.id })`.
  - Payment action: `.values({ bookingId: id, ...input.data, createdBy: user.id })`.
  - Sample data (`src/db/sample-data.ts`) stays as is (null author).
- [ ] **Step 4:** Run `pnpm typecheck && pnpm test`. Expected: PASS (including `server-actions-guarded.test.ts`).
- [ ] **Step 5 (manual, Review Focus 1):** `pnpm dev`, create a booking as the owner, then sign in as the sample admin (dev toolbar) and edit it. In Neon `dev`: `select created_by from booking where id = '<id>'` still holds the owner's id.
- [ ] **Step 6:** Commit: `feat(data): store who creates bookings, expenses, payments and documents`.

### Task 2: Origin label

**Files:**

- Modify: `src/lib/format.ts`
- Create: `src/domain/record-origin.ts`
- Test: `src/lib/__tests__/format.test.ts`, `src/domain/__tests__/record-origin.test.ts`

**Interfaces:**

- Produces:
  - `formatCreatedOn(createdAt: string, today: PlainDate): string` in `src/lib/format.ts`. `createdAt` is ISO; the day is `todayInArgentina(new Date(createdAt))`; same year as `today` → `formatDayMonth` ("3 dic"), otherwise `formatDateWithYear` ("3 dic 2025").
  - In `src/domain/record-origin.ts`:
    ```ts
    export type RecordOrigin = { authorId: string | null; authorName: string | null; createdAt: string };
    export type OriginStyle = "cargada" | "cargado" | "short";
    export function originLabel(
      origin: RecordOrigin,
      viewer: { id: string; today: PlainDate },
      style: OriginStyle,
    ): string;
    ```

- [ ] **Step 1: Write the failing tests.** `format.test.ts`, `describe("formatCreatedOn")`:
  - `formatCreatedOn("2026-12-03T15:00:00.000Z", d("2026-12-16"))` → `"3 dic"`
  - `formatCreatedOn("2026-12-03T01:30:00.000Z", d("2026-12-16"))` → `"2 dic"` (Argentina is UTC−3)
  - `formatCreatedOn("2025-12-03T15:00:00.000Z", d("2026-12-16"))` → `"3 dic 2025"`

  `record-origin.test.ts`, with `viewer = { id: "u-me", today: "2026-12-16" }`, `at = "2026-12-03T15:00:00.000Z"`:
  - author Ana (`u-ana`): `cargada` → `"Cargada por Ana · 3 dic"`, `cargado` → `"Cargado por Ana · 3 dic"`, `short` → `"Ana · 3 dic"`
  - author is viewer (`u-me`): `cargada` → `"Cargada por vos · 3 dic"`, `short` → `"Vos · 3 dic"`
  - no author (`authorId: null, authorName: null`): `cargada` → `"Cargada el 3 dic"`, `cargado` → `"Cargado el 3 dic"`, `short` → `"3 dic"`
  - `authorId` set but `authorName` null (account gone): same as no author.

  Normalize spaces with the file's existing `nbsp` helper if date-fns emits non-breaking ones.

- [ ] **Step 2:** `pnpm test src/lib/__tests__/format.test.ts src/domain/__tests__/record-origin.test.ts` → FAIL (not defined).
- [ ] **Step 3:** Implement both functions with the signatures above.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit: `feat(domain): label who created a record and when`.

### Task 3: Origins in the property view

**Files:**

- Modify: `src/data/types.ts` (`PropertyData`)
- Modify: `src/data/server/queries.ts` (`loadPropertyView`)
- Modify: any other place that builds a `PropertyData` (TypeScript will list them; e.g. seeds, test utils) — give them `origins: {}`.

**Interfaces:**

- Consumes: `RecordOrigin` from Task 2; `createdBy` columns from Task 1.
- Produces: `PropertyData.origins: Record<string, RecordOrigin>`, keyed by the record id (booking, expense, payment or document; ids are unique UUIDs across tables). Every booking, expense, payment and document in the view has an entry; `createdAt` comes from `createdAt` (booking, expense, payment) or `uploadedAt` (document), as ISO.

- [ ] **Step 1:** Add `origins` to `PropertyData` with a doc comment: "Who created each booking, expense, payment and document, and when, keyed by its id."
- [ ] **Step 2:** In `loadPropertyView`, after loading bookings, expenses, payments and documents: collect the distinct non-null `createdBy` ids, load their names with one `db.query.user.findMany({ columns: { id: true, name: true }, where: inArray(id, ids) })` (skip when empty), and build `origins`. Resolve names from `user`, not `member`.
- [ ] **Step 3:** `pnpm typecheck && pnpm test` → PASS.
- [ ] **Step 4 (manual, Review Focus 2):** with a record created by the sample admin, remove the admin from the property (Miembros) and reload the owner's view: `origins[id].authorName` is still the admin's name (visible once Task 4 lands; check it then).
- [ ] **Step 5:** Commit: `feat(data): send record origins with the property view`.

### Task 4: Show the author

**Files:**

- Modify: `src/features/bookings/booking-detail.tsx`
- Modify: `src/features/bookings/payments-section.tsx`
- Modify: `src/features/bookings/documents-section.tsx`
- Modify: `src/features/expenses/expenses-screen.tsx` (`ExpenseRow`)
- Modify: `docs/DECISIONS.md`

**Interfaces:**

- Consumes: `useProperty()` → `{ user, today, data: { origins } }`; `originLabel(origin, { id: user.id, today }, style)`.

When a record has no `origins` entry (just created, before the refresh lands), render nothing for it.

- [ ] **Step 1: Booking detail.** Under the ticket card (before the turnover notices), one line `mx-[22px] mt-3 text-[13px] text-ink-3`: `originLabel(..., "cargada")`.
- [ ] **Step 2: Payments.** Under each "Pago del …" label, a second line `text-xs text-ink-4` with `"short"`. Keep the 28px row min height and the delete button aligned.
- [ ] **Step 3: Documents.** Replace `subido el {formatDayMonth(doc.uploadedAt.slice(0, 10))}` with the `"short"` label: `{TYPE} · {size} · Ana · 3 dic`. This also fixes the UTC day the old slice showed.
- [ ] **Step 4: Expenses.** In `ExpenseRow`, a second meta line `mt-0.5 block text-xs text-ink-4` with `"cargado"` ("Cargado por Ana · 3 dic"). It doesn't go on the first meta line, so it isn't confused with the expense date.
- [ ] **Step 5:** `docs/DECISIONS.md`, new entry "Record author (2026-12-16)": `created_by` on the four tables, set only by the actions; every member sees it; older records show only the date; names come from `user`, so removed members still appear; edits and deletions are left to the later activity history.
- [ ] **Step 6:** `pnpm check` → PASS. In `pnpm dev`, check at mobile and desktop widths, light and dark: booking detail, a payment, a document, an expense, as owner and as sample admin, including the Review Focus 2 check from Task 3.
- [ ] **Step 7:** Commit: `feat(ui): show who created bookings, payments, documents and expenses`.
