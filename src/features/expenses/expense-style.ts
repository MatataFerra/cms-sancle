import type { ExpenseCategory } from "@/domain/model";

export const CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  damage: "Rotura",
  maintenance: "Mantenimiento",
  cleaning: "Limpieza",
  utilities: "Servicios",
  issue: "Problema",
  other: "Otro",
};

/** Literal class names so Tailwind can see them. */
export const CATEGORY_TEXT: Record<ExpenseCategory, string> = {
  damage: "text-cat-damage",
  maintenance: "text-cat-maintenance",
  cleaning: "text-cat-cleaning",
  utilities: "text-cat-utilities",
  issue: "text-cat-issue",
  other: "text-cat-other",
};

export const CATEGORY_BG: Record<ExpenseCategory, string> = {
  damage: "bg-cat-damage",
  maintenance: "bg-cat-maintenance",
  cleaning: "bg-cat-cleaning",
  utilities: "bg-cat-utilities",
  issue: "bg-cat-issue",
  other: "bg-cat-other",
};

export const CATEGORY_TINT: Record<ExpenseCategory, string> = {
  damage: "bg-cat-damage-tint",
  maintenance: "bg-cat-maintenance-tint",
  cleaning: "bg-cat-cleaning-tint",
  utilities: "bg-cat-utilities-tint",
  issue: "bg-cat-issue-tint",
  other: "bg-cat-other-tint",
};

export const CATEGORY_BORDER: Record<ExpenseCategory, string> = {
  damage: "border-cat-damage",
  maintenance: "border-cat-maintenance",
  cleaning: "border-cat-cleaning",
  utilities: "border-cat-utilities",
  issue: "border-cat-issue",
  other: "border-cat-other",
};
