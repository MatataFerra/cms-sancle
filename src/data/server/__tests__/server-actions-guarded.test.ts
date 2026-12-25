import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Every exported function of a "use server" file is a public endpoint: anyone can POST to it.
 * Authorization lives in the app, not in the database (no row-level security), so this test
 * is the safety net for a new action that forgets to check who's calling.
 *
 * An action passes when it calls a guard: `getCurrentUser` (who is signed in), `authorize`
 * (their role on the property) or `getAccountOwner` (signed in, even if deactivated: only for
 * reactivating), directly or through a helper in the same file that does.
 */

const SRC = path.resolve(import.meta.dirname, "../../..");
const GUARDS = new Set(["getCurrentUser", "authorize", "getAccountOwner"]);

/** Actions that are public on purpose, each with the reason. */
const PUBLIC: Record<string, string> = {
  // Says whether an address is a throwaway domain; reads no data.
  "data/server/sign-up-actions.ts#throwawayEmailError": "no data access",
  // Whoever confirms has no session yet; the signed token from the email is the proof.
  "data/server/confirm-email-actions.ts#confirmEmailAction": "authorized by the emailed token",
};

/** Dev-only actions: allowed only if they refuse to run in production. */
const DEV_ONLY = new Set(["data/server/actions.ts#signInAsSampleAdminAction"]);

function serverActionFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : serverActionFiles(full);
    if (!/\.tsx?$/.test(entry.name)) return [];
    return /^\s*["']use server["']/.test(readFileSync(full, "utf8")) ? [full] : [];
  });
}

function calledNames(node: ts.Node): Set<string> {
  const names = new Set<string>();
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) names.add(n.expression.text);
    ts.forEachChild(n, visit);
  };
  visit(node);
  return names;
}

function analyze(file: string) {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest);
  const functions = new Map<string, { exported: boolean; calls: Set<string>; text: string }>();
  for (const statement of source.statements) {
    if (!ts.isFunctionDeclaration(statement) || !statement.name || !statement.body) continue;
    functions.set(statement.name.text, {
      exported: (ts.getModifiers(statement) ?? []).some(
        (m) => m.kind === ts.SyntaxKind.ExportKeyword,
      ),
      calls: calledNames(statement.body),
      text: statement.body.getText(source),
    });
  }
  // Local helpers that call a guard count as guards (authorizeAll, batchRows…).
  const guards = new Set(GUARDS);
  for (let changed = true; changed;) {
    changed = false;
    for (const [name, fn] of functions) {
      if (!guards.has(name) && [...fn.calls].some((c) => guards.has(c))) {
        guards.add(name);
        changed = true;
      }
    }
  }
  return [...functions]
    .filter(([, fn]) => fn.exported)
    .map(([name, fn]) => ({
      id: `${path.relative(SRC, file)}#${name}`,
      guarded: [...fn.calls].some((c) => guards.has(c)),
      refusesProduction: fn.text.includes('process.env.NODE_ENV === "production"'),
    }));
}

const actions = serverActionFiles(SRC).flatMap(analyze);

describe("server actions", () => {
  it("finds the action files", () => {
    expect(actions.length).toBeGreaterThan(10);
  });

  it.each(actions)("$id checks who is calling", ({ id, guarded, refusesProduction }) => {
    if (id in PUBLIC) return;
    if (DEV_ONLY.has(id)) {
      expect(refusesProduction, `${id} must refuse to run in production`).toBe(true);
      return;
    }
    expect(
      guarded,
      `${id} must call getCurrentUser() or authorize() (or be listed in PUBLIC with a reason)`,
    ).toBe(true);
  });

  it("keeps the allowlists current", () => {
    const ids = new Set(actions.map((a) => a.id));
    for (const id of [...Object.keys(PUBLIC), ...DEV_ONLY]) expect(ids).toContain(id);
  });
});
