import { EXPENSE_CATEGORIES } from "@/domain/vocabulary";

import { CATEGORY_LABEL } from "./expense-style";

/** The expense categories as the options of a `Select`. */
export function CategoryOptions() {
  return EXPENSE_CATEGORIES.map((category) => (
    <option key={category} value={category}>
      {CATEGORY_LABEL[category]}
    </option>
  ));
}
