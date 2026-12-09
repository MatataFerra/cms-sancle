/**
 * Deleting a property can't be undone, so the owner types its name to confirm. Spacing and
 * case don't matter ("dúplex  san clemente" confirms "Dúplex San Clemente"); accents do.
 */
export function confirmsPropertyName(typed: string, name: string): boolean {
  const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
  return normalize(typed) !== "" && normalize(typed) === normalize(name);
}
