# Contact Edit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Edit a contact's name, phone, email and city from the contact card on the Contactos screen.

**Architecture:** A pure Zod schema + duplicate-name check in `src/domain/contact-input.ts`; a Server Action that authorizes `contact:update` on the current property, confirms the contact belongs to that property's agenda, and maps the unique-index violation to a readable error; a `Repository.updateContact` method; an inline edit mode in `ContactCard`.

**Tech Stack:** Next.js 16 Server Actions, Drizzle (Neon), Zod 4, Vitest, Tailwind v4 tokens.

**Spec:** `docs/superpowers/specs/2026-12-10-contact-edit-design.md`

## Global Constraints

- UI copy in Rioplatense Spanish; code in English.
- `src/domain/contacts.ts` and `src/features/contacts/contacts-screen.tsx` must not import zod (client bundle rule). Only `contact-input.ts` and server code import the schema.
- Tests live in `src/domain/__tests__/`.
- Semantic Tailwind tokens only; 44px touch targets; real `<button>`; visible focus.
- Every write: Zod validate → `authorize(propertyId, action)` → mutate → `refresh()`.
- Run `pnpm check` before each commit. Conventional Commits, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- Renaming to a name that differs only in case/spacing from **another** contact ("pablo  gómez" vs "Pablo Gómez") → rejected with "Ya hay un contacto llamado Pablo Gómez." (Task 1 test).
- Renaming a contact to a different casing of **its own** name ("andres molina" → "Andrés Molina") → allowed (Task 1 test).
- Clearing phone/email/city (empty strings) → stored as `null`, not `""` (Task 1 test).
- A contactId from another owner's agenda sent to an action on my property → `ForbiddenError`, nothing updated (Task 2: `where` filters by both id and addressBookId).
- Race: two edits / a booking save creating the same name at once → unique index `23505` → same readable error, not a 500 (Task 2).

---

### Task 1: Contact input schema and duplicate-name check

**Files:**
- Create: `src/domain/contact-input.ts`
- Modify: `src/domain/contacts.ts` (add `duplicateNameError`; stays zod-free so the client can use it)
- Test: `src/domain/__tests__/contact-input.test.ts`, `src/domain/__tests__/contacts.test.ts`

**Interfaces:**
- Produces:
  - `contactInputSchema` — Zod object `{ name, phone, email, city }`; output type `ContactInput = { name: string; phone: string | null; email: string | null; city: string | null }`.
    - `name`: trim, min 1 "Falta el nombre.", max `MAX_NAME_LENGTH` (from `./model`) "El nombre es muy largo."
    - `phone`, `city`: trimmed, max 200, `""`/null → null.
    - `email`: `""` | valid email ("El email no es válido.") | null → `""` becomes null.
    - Reuse: move `emptyToNull` and `optionalTrimmed` out of `booking-input.ts` into `contact-input.ts` and import them back into `booking-input.ts` (DRY; no behavior change).
  - In `src/domain/contacts.ts`: `duplicateNameError(contacts: readonly Pick<Contact,"id"|"name">[], contactId: string, name: string): string | null` — returns `Ya hay un contacto llamado ${other.name}.` when `findContactByName` (from `./contacts`) matches a contact whose id ≠ `contactId`, else null.

- [ ] **Step 1: Write failing tests** (schema cases in `contact-input.test.ts`, `duplicateNameError` cases in `contacts.test.ts`):
  - `parses and nulls blank optionals`: `contactInputSchema.parse({ name: "  Ana Paz ", phone: "", email: "", city: "  " })` → `{ name: "Ana Paz", phone: null, email: null, city: null }`.
  - `rejects empty name` → `safeParse({ name: " ", phone: null, email: null, city: null }).success === false` with message "Falta el nombre."
  - `rejects invalid email` → message "El email no es válido."
  - `duplicateNameError flags another contact case-insensitively`: contacts `[{id:"a",name:"Pablo Gómez"},{id:"b",name:"Ana"}]`, `duplicateNameError(contacts, "b", "pablo  gómez")` → `"Ya hay un contacto llamado Pablo Gómez."`
  - `duplicateNameError allows renaming yourself`: `duplicateNameError(contacts, "a", "PABLO GÓMEZ")` → `null`.
- [ ] **Step 2:** `pnpm test src/domain/__tests__/contact-input.test.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement `src/domain/contact-input.ts`; update `booking-input.ts` imports.
- [ ] **Step 4:** `pnpm test` → all pass (including existing `booking-input.test.ts`).
- [ ] **Step 5:** `pnpm check`, then commit `feat(contacts): contact input schema and duplicate-name check`.

### Task 2: Server action and repository method

**Files:**
- Modify: `src/data/server/actions.ts` (new action after `deleteBookingAction`)
- Modify: `src/data/repository.ts`, `src/data/server-repository.ts`

**Interfaces:**
- Consumes: `contactInputSchema`, `duplicateNameError` (Task 1); `authorize`, `toContact`, `refresh`.
- Produces:
  - `updateContactAction(propertyId: string, contactId: string, input: unknown): Promise<Result<Contact, string>>`
  - `Repository.updateContact(args: { propertyId: string; contactId: string; input: ContactInput }): Promise<Result<Contact, string>>`, wired to the action in `serverRepository`.

Behavior of the action, in order:
1. `uuid.parse` both ids; `authorize(propertyId, "contact:update")`.
2. Load the property's `addressBookId`; throw `ForbiddenError` if missing.
3. Parse input with `contactInputSchema.safeParse`; on failure return `{ ok: false, error: firstIssue.message }`.
4. Load the agenda's contacts (`id`, `name`); if `contactId` isn't among them → `ForbiddenError`. If `duplicateNameError(...)` returns a message → `{ ok: false, error }`.
5. `update contact set name, phone, email, city where id = contactId and address_book_id = addressBookId returning *`. Catch Postgres `23505` (same cause-unwrapping as `isOverlapViolation`; add a sibling `isUniqueViolation`) → `{ ok: false, error: \`Ya hay un contacto llamado ${input.name}.\` }`.
6. `refresh()`; return `{ ok: true, value: toContact(row) }`.

- [ ] **Step 1:** Implement the action, `isUniqueViolation`, the Repository type and wiring.
- [ ] **Step 2:** `pnpm check` → typecheck, lint, tests pass. (Actions aren't unit-tested in this repo; the domain rules are covered in Task 1, and Task 3 verifies end to end.)
- [ ] **Step 3:** Commit `feat(contacts): update contact server action`.

### Task 3: Inline edit mode in the contact card

**Files:**
- Modify: `src/features/contacts/contacts-screen.tsx`

**Interfaces:**
- Consumes: `useRepository().updateContact` (Task 2), `useCan("contact:update")`, `Field`/`TextInput` from `@/components/ui/field`, `buttonClass`.

Behavior:
- In `ContactCard`, when `useCan("contact:update")`, show a "Editar" button (`variant` matching the existing secondary/outline style in `button.tsx`) next to "Nueva reserva para X".
- Editing replaces the name + phone/email/city block with a form: fields Nombre (required), Teléfono (`type="tel"`), Email (`type="email"`), Ciudad, initialized from the contact; buttons "Cancelar" and "Guardar" (disabled + "Guardando…" while pending, via `useTransition`).
- Submit calls `updateContact({ propertyId: property.id, contactId: contact.id, input })`. On `ok:false`, show the error under the form with `role="alert"` and stay in edit mode. On success, leave edit mode (the `refresh()` re-renders the list and card).
- Switching to another contact exits edit mode: key the card by `contact.id` at the call site (`<ContactCard key={selected.id} … />`).
- Before submitting, run `duplicateNameError(data.contacts, contact.id, name)` (from `@/domain/contacts`, zod-free) for instant feedback; the server remains the authority.

- [ ] **Step 1:** Implement.
- [ ] **Step 2:** `pnpm check` passes.
- [ ] **Step 3:** Manual check with `pnpm dev` (dev branch, sample data): rename a contact → list and card update; rename to an existing contact's name in other casing → error, nothing saved; clear phone → disappears from the card; as admin (role override) the button shows; on a 390px-wide viewport the form stacks without horizontal scroll.
- [ ] **Step 4:** Commit `feat(contacts): edit contact from the contact card`, including the spec and this plan.
