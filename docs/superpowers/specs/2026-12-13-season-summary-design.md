# Season summary — design

Approved 2026-12-13.

## Intent

Owners want to know, at a glance, **how much they earned in the season and its total occupancy**, and to look back at past seasons. Today every figure is per month, so answering "how did this summer go?" means paging month by month and adding up in your head. Creating one property per season is not the answer: it splits history and duplicates settings and members.

## Goals / non-goals

- Goal: season occupancy and season net next to the monthly figures, with past seasons reachable.
- Non-goals: charts, a dashboard, season-vs-season comparison, per-year season exceptions, archiving properties (noted for later).
- Anti-goal: new screens or navigation to reach the season figures.

## Approaches

- **A. One recurring month window per property** (chosen). Set once in settings (default November → March); each year's season derives from it. Minimal UI, history exists from day one. Trade-off: a year with a different season can't be marked, and changing the window recomputes past seasons.
- **B. Hand-entered seasons** (name + dates per year). Fully flexible, but needs CRUD and shows nothing if you forget to create one. Rejected as not worth it; A can grow into B later.

## Design

**Settings** (`/propiedades/[slug]/ajustes`): a "Temporada" section with two month selects, *Desde* and *Hasta*, default November → March. The window may wrap the year. Only roles with `property:update` can change it. Stored as two integer columns on `property` (1–12) with a migration.

**Calendar season band**: the season shown is the one **containing the month being viewed**, so moving months with the dock also walks through seasons.

- Revised after the first build (2026-12-13): season net comes first. A full-width band sits **above** the month cards: `Temporada 26/27 · nov–mar`, the season net in large type, cobrado − gastos, por cobrar, and season occupancy (nights + a single progress bar). Reading order: season → month → detail. The month cards keep no season lines.
- Months outside the window show no band.
- Admins see the band with season occupancy only, never season net (same rule as the monthly net).

**Calculation**: same rules as the month.

- Income = collected amounts prorated by night; net = income − expenses not charged to the guest. Expenses are counted by date inside the season.
- Occupancy = guest nights / days in the whole season (owner use doesn't count). An ongoing season includes nights already booked ahead, and net includes what has been collected so far.
- Label: `Temporada 26/27` when the window wraps the year, `Temporada 2027` otherwise.

**Domain**: the monthly calculation becomes a date-range calculation and the month is a particular case of it; a pure helper resolves the season for a month and window. Tests cover a stay crossing the season edge, wrapping and non-wrapping windows, and months outside the season. The spec's January 2027 acceptance figures must still hold.

## Left to the builder

The exact type and function names, where the season figures are computed (client from the property data, like the monthly figures), and the copy on the settings section.
