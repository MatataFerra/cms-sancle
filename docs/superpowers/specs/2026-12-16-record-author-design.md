# Record author — design

Approved 2026-12-16.

## Intent

Owners who work with admins want to know **who loaded each record and when**, so they know whom to ask about a booking, an expense, a payment or a document without chasing people. This is the first step towards a full activity history (edits and deletions), which comes later.

## Goals / non-goals

- Goal: bookings, expenses, payments and documents record who created them; every member of the property sees the author and the creation date.
- Non-goals: who edited or deleted something (the later activity history), filtering or searching by author, notifications.
- Anti-goal: an author that can be set or faked from the client.

## Approaches

- **A. An author column on each table** (chosen). `created_by` on `booking`, `expense`, `booking_payment` and `booking_document`, set by the Server Action from `getCurrentUser()`. Simple and enough for "who created it". Trade-off: knows nothing about edits or deletions.
- **B. An activity log table** (events: created / edited / deleted). Answers "who deleted this?" too, but it's a bigger build. Deferred: it's the later history, and A doesn't get in its way.

## Design

**Data**: nullable `created_by text` referencing `user.id` with `on delete set null` on the four tables, plus a migration. Records that already exist stay without an author; there's no honest way to rebuild it. Accounts are only deactivated, never deleted, so the author's name stays available; if a row is ever deleted, the record survives without an author.

**Writes**: the actions that create a booking, an expense, a payment or a document (`src/data/server/actions.ts`, `payment-actions.ts`) set `created_by` to the current user's id. No form field, nothing from the client. Sample data and seeds may leave it null or use the seeding user.

**Reads**: every member (owner and admin) gets, with each record, its author's name (or null) and its creation date. The author is resolved from `user` even when they're no longer a member of the property: a removed admin's records keep showing their name.

**What people see** (Rioplatense copy):

- Booking detail, under the booking data: `Cargada por Ana · 3 dic`.
- Each payment and each document: `Ana · 3 dic` in small text.
- Expenses: the author and date on the row or its detail, wherever it fits.
- When the author is the viewer: `Vos` (`Cargada por vos · 3 dic`).
- No author (older records): the date only, `Cargada el 3 dic`.
- Dates show the day and the month; the year only when it isn't the current one. Computed in `America/Argentina/Buenos_Aires`.

**Privacy**: members already see each other's names on the Miembros screen, so this exposes nothing new to anyone. No privacy policy change.

## Left to the builder

The type and field names in the domain, how the author's name reaches the client (joined per row, or a small map of people for the property), the exact placement in the expenses screen, and the date formatting helper (reuse `src/lib/format.ts` if one fits).
