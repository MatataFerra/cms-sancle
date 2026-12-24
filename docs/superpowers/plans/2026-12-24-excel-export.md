# Excel export: design and plan

**Goal:** an owner downloads a complete `.xlsx` of one property for an exact period.

## Decisions (agreed 2026-12-24)
- **The period is exact.** A stay that crosses its edges counts only the nights inside, with the matching share of the money (same proration as the app: `periodFinance`).
- **Periods:** the month on screen, its season, everything, or a custom range with both days included.
- **"Cobrado" is the total collected**, deposit included. The deposit has no date of its own and that stays as is: the Pagos sheet says so.
- **Payments and expenses** are listed by their own date, when it falls inside the period.
- Owners only (`finance:view`). No guest phones, emails or documents: the file gets forwarded.

## Approaches
1. **Server route that streams the file (picked):** the role is checked on the server, a plain link downloads well on phones, no Excel code in the browser.
2. Build it in the browser from the loaded data: no request, but blob downloads are unreliable in iOS home-screen apps.
3. CSV: no library, but a single sheet and no real dates or formats.

Library: `write-excel-file` (MIT, small, maintained). `exceljs` has had no release since 2024.

## Tasks
1. `src/domain/period-report.ts`: `periodReport(data, range)` and `fullRange(data, today)`, pure, with tests.
2. `src/features/reports/workbook.ts`: report → sheets Resumen, Reservas, Pagos, Gastos, with tests.
3. `GET /api/exportar/[slug]?desde=&hasta=`: session, role, range validation, download headers.
4. `src/features/reports/export-dialog.tsx`: period picker in Gastos; skeleton updated.

## Review focus
- Stay crossing both edges of the period: only the nights inside.
- Sum of the Reservas sheet equals Resumen.
- An admin or a stranger asking for the URL directly gets a 404.
- Guest names or notes starting with `=` stay text, never a formula.
- Property without data: valid file with zeros.
