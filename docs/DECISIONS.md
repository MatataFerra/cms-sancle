# Decisions

Settled in the kickoff session (2026-12-07). The spec (`docs/spec.md`) still rules business logic; these extend or override it.

## Product
- **Multi-owner CMS** (overrides spec's single owner): each account can own N properties; each property has separate calendar/screens and its own members.
- **Roles per property:** `owner` (everything) and `admin` (operates bookings, contacts, documents, expenses; sees rates and balances but **not** monthly income/net/margin; cannot delete or manage members/property). Encoded in a pure `can(role, action)`.
- Contacts and the booking `code` sequence are **per property**.
- Sign-up by **allowlist** (`AUTH_ALLOWED_EMAILS`), opened later with a flag; admins join by email invitation.

## Stack
- Next.js 16 App Router (Cache Components on), React Compiler, TypeScript strict, Node **26** everywhere (`.nvmrc`, `engines`, CI, Vercel), pnpm 12.
- Tailwind v4 semantic tokens; **dark mode** (System / Light / Dark) via `data-theme` + inline script (no `next-themes`, following Next's "preventing flash" guide).
- Base UI for headless primitives; everything else hand-built.
- Zod everywhere; env via `@t3-oss/env-nextjs`; UUID v7 ids.
- date-fns (`es` locale) + `Intl` `es-AR`; plain `YYYY-MM-DD` dates; "today" in Argentina time.
- Persistence: stage 3 Zustand `persist` behind an async `Repository`; then **Neon** Postgres (`main` + `dev` branches) with **Drizzle**; files in **Cloudflare R2** (private, presigned URLs).
- Auth: **better-auth** — email/password + Google, `organization` plugin modelling properties; mail via **Resend** + React Email.
- Quality: ESLint (typescript-eslint strictTypeChecked), Prettier + Tailwind plugin, simple-git-hooks + lint-staged + commitlint, Vitest now / Playwright later.

## Domain (stage 2)
- Bookings store the **palette id** (`sea`, `ocean`…), not the hex, so colors map to theme tokens and adapt to dark mode. Owner use has its own reserved color outside the palette.
- Owner-use bookings have `code: null` (shown as `—`) and `contactId: null`; the schema enforces both.
- Monthly income is prorated with exact fractions and rounded once at the end (integer ARS).
- `admin` may delete documents (to fix wrong uploads); deleting bookings and expenses stays owner-only.
- Domain functions are pure and take `today` explicitly; callers pass `todayInArgentina()`.

## Local-data stage (stage 3)
- Reads come from hooks in `src/data/hooks.ts` and flow to screens through a property context; writes go through the async `Repository` (`src/data/repository.ts`). Stage 4 swaps the local implementation for Server Actions.
- Pure save logic (`planBookingSave`) lives in the domain so the server can reuse it.
- The property layout always renders `{children}`; screens wait for hydrated data with `<PropertyReady>`. This keeps Next 16 instant-navigation validation working.
- "Today" is computed on the client after hydration, never during prerender.
- The dev toolbar (role preview as admin, restore sample data) only renders in development.
- Booking create and edit reuse the calendar screen with the form in the side panel (`/reservas/nueva`, `/reservas/[id]/editar`), with no intercepted routes.
- Local documents store metadata only. Download arrives with R2 in stage 4.
- Tests live in `__tests__/` folders next to the code they cover.

## Repo & deploy
- Public GitHub repo `cms-sancle`; `main` + `feat/...`; Conventional Commits in English. No license (all rights reserved).
- `docs/prototipo.html` and `.env*` never committed.
- CI (GitHub Actions) runs typecheck, lint, format, test, build on every PR and on `main`.
- Vercel deploys **only `main`** (preview deployments disabled in `vercel.json`).

## Stages
1. Infra + visual shell ✅
2. Domain logic in `src/domain/` with tests (incl. Jan 2027 acceptance: net $2.136.000) and permissions ✅
3. Calendar and all screens on local data (two seeded properties, simulated user with role switcher) ✅
4. Neon + Drizzle → better-auth + organizations + Resend → R2 documents.
