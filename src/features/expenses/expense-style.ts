import type { ExpenseCategory } from "@/domain/model";

export const CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  damage: "Rotura",
  maintenance: "Mantenimiento",
  plumbing: "Plomería",
  electricity: "Electricidad",
  cleaning: "Limpieza",
  utilities: "Servicios",
  issue: "Problema",
  other: "Otro",
};

/** Literal class names so Tailwind can see them. */
export const CATEGORY_TEXT: Record<ExpenseCategory, string> = {
  damage: "text-cat-damage",
  maintenance: "text-cat-maintenance",
  plumbing: "text-cat-plumbing",
  electricity: "text-cat-electricity",
  cleaning: "text-cat-cleaning",
  utilities: "text-cat-utilities",
  issue: "text-cat-issue",
  other: "text-cat-other",
};

export const CATEGORY_BG: Record<ExpenseCategory, string> = {
  damage: "bg-cat-damage",
  maintenance: "bg-cat-maintenance",
  plumbing: "bg-cat-plumbing",
  electricity: "bg-cat-electricity",
  cleaning: "bg-cat-cleaning",
  utilities: "bg-cat-utilities",
  issue: "bg-cat-issue",
  other: "bg-cat-other",
};

export const CATEGORY_TINT: Record<ExpenseCategory, string> = {
  damage: "bg-cat-damage-tint",
  maintenance: "bg-cat-maintenance-tint",
  plumbing: "bg-cat-plumbing-tint",
  electricity: "bg-cat-electricity-tint",
  cleaning: "bg-cat-cleaning-tint",
  utilities: "bg-cat-utilities-tint",
  issue: "bg-cat-issue-tint",
  other: "bg-cat-other-tint",
};

export const CATEGORY_BORDER: Record<ExpenseCategory, string> = {
  damage: "border-cat-damage",
  maintenance: "border-cat-maintenance",
  plumbing: "border-cat-plumbing",
  electricity: "border-cat-electricity",
  cleaning: "border-cat-cleaning",
  utilities: "border-cat-utilities",
  issue: "border-cat-issue",
  other: "border-cat-other",
};
