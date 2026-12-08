const moneyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

const integerFormatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** Amounts are integer pesos: 90000 → "$ 90.000". */
export function formatMoney(amount: number): string {
  return moneyFormatter.format(amount);
}

export function formatInteger(value: number): string {
  return integerFormatter.format(value);
}
