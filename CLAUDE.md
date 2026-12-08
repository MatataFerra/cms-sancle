@AGENTS.md

# cms-sancle

CMS for property owners to manage seasonal rentals: bookings calendar, expenses & damages, guest contacts and documents. Each owner has N properties; each property has its own members (`owner` / `admin`) and isolated data.

- **Functional + visual reference:** `docs/spec.md` (source of truth for business rules). `docs/prototipo.html` is local-only (gitignored) — styles and calculation logic.
- **Domain vocabulary:** `docs/GLOSSARY.md`. Code is in **English** using that glossary; UI copy is **Rioplatense Spanish** ("tocá", "elegí"); URL segments and query params are **Spanish without ñ** (`/propiedades/[slug]/calendario?mes=2027-01&reserva=ID`).
- **Decisions log:** `docs/DECISIONS.md`.

## Commands

Node 26 (`nvm use`), pnpm 12.

|                                 |                                                                  |
| ------------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                      | dev server                                                       |
| `pnpm check`                    | typecheck + lint + format check + tests (run before committing)  |
| `pnpm test` / `pnpm test:watch` | Vitest                                                           |
| `pnpm build`                    | production build                                                 |
| `pnpm db:generate --name x`     | new SQL migration from `src/db/schema.ts` (commit it)            |
| `pnpm db:migrate`               | apply migrations to `DATABASE_URL_UNPOOLED` (local: Neon `dev`)  |
| `scripts/setup-production.sh`   | guided setup of Google, Resend, R2 and Vercel production env     |
| `scripts/setup-domain.sh`       | custom domain: Vercel DNS, Resend, Google, R2 CORS, switch-over  |
| `pnpm db:seed <email>`          | load the spec sample data for an existing user (dev branch only) |

## Conventions

- TypeScript strict + `noUncheckedIndexedAccess`; ESLint `strictTypeChecked`; Prettier with Tailwind class sorting.
- Dates: `PlainDate` (`YYYY-MM-DD` strings, `src/lib/dates.ts`), no time zones for check-in/out. "Today" is always computed in `America/Argentina/Buenos_Aires`. Money: integer ARS, formatted via `src/lib/format.ts`.
- Styling: semantic Tailwind v4 tokens in `src/app/globals.css` (`bg-page`, `text-ink`, `bg-accent`, `bg-booking-*`…). Never hardcode hex in components. Every token has a dark-mode value under `[data-theme="dark"]`.
- Components are hand-built from the prototype; use **Base UI** (`@base-ui/react`) only for hard-to-make-accessible primitives (dialog, combobox, popover, tooltip).
- Auth: every query and Server Action gets the user from `getCurrentUser()` (`src/auth/current-user.ts`) and the role from the `member` table; never trust the client or the proxy alone.
- Accessibility: real `<button>`/`<a>`, 44px touch targets, `aria-label` on icon-only buttons, AA contrast, visible focus.
- Data: reads run on the server (`src/data/server/queries.ts`) and reach client screens as a promise in the property context (`use()`); writes go through the async `Repository`, backed by Server Actions (`src/data/server/actions.ts`) that validate with Zod, check `can(role, action)` and call `refresh()`. Schema and migrations: `src/db/`, `drizzle/`.
- Client bundle: modules client screens import (`src/lib/dates.ts`, `src/domain/vocabulary.ts`, most of `src/domain/`) stay free of zod; schemas live in `src/lib/date-schemas.ts`, `src/domain/model.ts`, `document-upload.ts`, `booking-input.ts`. UI that isn't on screen at first load (the booking form) is loaded with `next/dynamic`.
- Pure business logic lives in `src/domain/`. Tests live in a `__tests__/` folder next to the code they cover (`src/domain/__tests__/finance.test.ts`), never beside the source file.
- Git: `main` + `feat/...` branches, Conventional Commits in English (enforced by commitlint). Only `main` deploys to Vercel.

## Layout

```
src/
  app/              routes (thin)
  features/         calendar/ bookings/ expenses/ contacts/
  domain/           pure logic + tests
  data/             repository interface, server queries + actions
  db/               Drizzle schema (domain + better-auth), client, seed
  auth/             better-auth config, session helpers, email sending
  emails/           React Email templates
  storage/          R2 (presigned URLs) + local dev stand-in
  proxy.ts          optimistic session-cookie gate (real checks in getCurrentUser)
  components/ui/    primitives (Base UI based)
  components/shell/ header, tabs, dock, logo
  lib/              dates, format, routes, cn
  env.ts            validated env vars (@t3-oss/env-nextjs)
```
