import { describe, expect, it } from "vitest";

import { agenda, eventsByDay, eventsOn, missesExpense } from "../events";
import { eventExpenseInputSchema, houseEventInputSchema, type HouseEvent } from "../model";
import { date } from "./test-utils";

const event = (id: string, day: string, over: Partial<HouseEvent> = {}): HouseEvent => ({
  id,
  propertyId: "p1",
  date: date(day),
  time: null,
  title: id,
  notes: null,
  done: false,
  plannedExpense: null,
  expenseId: null,
  ...over,
});

const events = [
  event("reunión", "2027-01-14", { time: "16:30", done: true }),
  event("plomero", "2027-01-14", { time: "09:00" }),
  event("pintor", "2027-01-14"),
  event("gasista", "2027-01-10", { time: "11:00" }),
  event("jardinero", "2027-01-09", { done: true }),
  event("electricista", "2027-01-20"),
];
const ids = (list: HouseEvent[]) => list.map((e) => e.id);

describe("events", () => {
  it("lists a day's events by time, the ones without it first", () => {
    expect(ids(eventsOn(events, date("2027-01-14")))).toEqual(["pintor", "plomero", "reunión"]);
  });

  it("counts them per day, and how many are pending", () => {
    const days = eventsByDay(events);
    expect(days.get(date("2027-01-14"))).toEqual({ total: 3, pending: 2 });
    expect(days.get(date("2027-01-09"))).toEqual({ total: 1, pending: 0 });
    expect(days.get(date("2027-01-15"))).toBeUndefined();
  });

  it("puts what was left behind apart from what's next, without the done ones", () => {
    const { overdue, next } = agenda(events, date("2027-01-14"));
    expect(ids(overdue)).toEqual(["gasista"]);
    expect(ids(next)).toEqual(["pintor", "plomero", "electricista"]);
    expect(ids(agenda(events, date("2027-01-14"), 1).next)).toEqual(["pintor"]);
  });
});

describe("an event's expense", () => {
  const plannedExpense = { category: "plumbing", estimate: 50000 } as const;

  it("is missing only once the event happened and until it's registered", () => {
    const planned = event("plomero", "2027-01-14", { plannedExpense });
    expect(missesExpense(planned)).toBe(false);
    expect(missesExpense({ ...planned, done: true })).toBe(true);
    expect(missesExpense({ ...planned, done: true, expenseId: "e1" })).toBe(false);
    expect(missesExpense({ ...planned, done: true, plannedExpense: null })).toBe(false);
  });

  it("keeps a done event in the agenda while its expense is missing", () => {
    const done = event("plomero", "2027-01-14", { plannedExpense, done: true });
    const { overdue, withoutExpense, next } = agenda([done], date("2027-01-20"));
    expect([ids(overdue), ids(withoutExpense), ids(next)]).toEqual([[], ["plomero"], []]);
  });

  it("needs an amount to be registered", () => {
    const input = {
      amount: 48000,
      category: "plumbing",
      date: "2027-01-14",
      chargedToGuest: false,
    };
    expect(eventExpenseInputSchema.safeParse(input).success).toBe(true);
    expect(eventExpenseInputSchema.safeParse({ ...input, amount: 0 }).success).toBe(false);
    expect(eventExpenseInputSchema.safeParse({ ...input, date: "" }).success).toBe(false);
  });
});

describe("houseEventInputSchema", () => {
  const input = {
    title: "Plomero",
    date: "2027-01-14",
    time: "11:00",
    notes: null,
    plannedExpense: null,
  };

  it("accepts an event with or without a time", () => {
    expect(houseEventInputSchema.safeParse(input).success).toBe(true);
    expect(houseEventInputSchema.safeParse({ ...input, time: null }).success).toBe(true);
  });

  it.each([{ title: "  " }, { date: "" }, { time: "25:00" }, { title: "x".repeat(121) }])(
    "rejects %o",
    (over) => {
      expect(houseEventInputSchema.safeParse({ ...input, ...over }).success).toBe(false);
    },
  );
});
