import type { Metadata } from "next";

import { PropertyReady } from "@/features/property/property-context";
import { ScreenFallback } from "@/features/property/property-shell";

import { ExpensesScreen } from "@/features/expenses/expenses-screen";

export const metadata: Metadata = { title: "Gastos y roturas" };

export default function ExpensesPage() {
  return (
    <PropertyReady fallback={<ScreenFallback />}>
      <ExpensesScreen />
    </PropertyReady>
  );
}
