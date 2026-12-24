import type { Metadata } from "next";

import { PropertyReady } from "@/features/property/property-context";
import { ExpensesFallback } from "@/features/property/screen-fallbacks";

import { ExpensesScreen } from "@/features/expenses/expenses-screen";

export const metadata: Metadata = { title: "Gastos y roturas" };

export default function ExpensesPage() {
  return (
    <PropertyReady fallback={<ExpensesFallback />}>
      <ExpensesScreen />
    </PropertyReady>
  );
}
