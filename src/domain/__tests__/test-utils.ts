import { plainDateSchema, yearMonthSchema } from "@/lib/dates";

export const date = (value: string) => plainDateSchema.parse(value);
export const month = (value: string) => yearMonthSchema.parse(value);
