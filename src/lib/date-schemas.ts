import { z } from "zod";

import {
  isRealDay,
  PLAIN_DATE_PATTERN,
  YEAR_MONTH_PATTERN,
  type PlainDate,
  type YearMonth,
} from "./dates";

/** Zod versions of the date readers in ./dates, for schemas validated on the server. */
export const plainDateSchema = z
  .string()
  .regex(PLAIN_DATE_PATTERN)
  .refine(isRealDay, "Fecha inexistente")
  .transform((value) => value as PlainDate);

export const yearMonthSchema = z
  .string()
  .regex(YEAR_MONTH_PATTERN)
  .transform((value) => value as YearMonth);
