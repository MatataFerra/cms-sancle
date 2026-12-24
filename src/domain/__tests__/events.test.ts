import { describe, expect, it } from "vitest";

import { agenda, eventsByDay, eventsOn } from "../events";
import { houseEventInputSchema, type HouseEvent } from "../model";
import { date } from "./test-utils";

const event = (id: string, day: string, over: Partial<HouseEvent> = {}): HouseEvent => ({
  id,
  propertyId: "p1",
  date: date(day),
  time: null,
  title: id,
  notes: null,
  done: false,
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

describe("houseEventInputSchema", () => {
  const input = { title: "Plomero", date: "2027-01-14", time: "11:00", notes: null };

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
