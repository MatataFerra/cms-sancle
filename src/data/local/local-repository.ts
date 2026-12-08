"use client";

import { v7 as uuidv7 } from "uuid";

import { planBookingSave } from "@/domain/booking-input";
import type { BookingDocument, Expense } from "@/domain/model";

import type { Repository } from "../repository";
import { useLocalStore, type LocalData } from "./store";

const getState = () => useLocalStore.getState();
const setState = (update: (state: LocalData) => Partial<LocalData>) => {
  useLocalStore.setState(update);
};

export const localRepository: Repository = {
  saveBooking({ propertyId, bookingId, input }) {
    const state = getState();
    const result = planBookingSave({
      input,
      propertyId,
      bookingId,
      bookings: state.bookings.filter((b) => b.propertyId === propertyId),
      contacts: state.contacts.filter((c) => c.propertyId === propertyId),
      newId: uuidv7,
      now: new Date(),
    });
    if (!result.ok) return Promise.resolve(result);

    const { booking, contact } = result.plan;
    setState((s) => ({
      bookings: upsert(s.bookings, booking),
      contacts: contact ? upsert(s.contacts, contact) : s.contacts,
    }));
    return Promise.resolve({ ok: true, value: booking });
  },

  markDepositPaid(bookingId) {
    setState((s) => ({
      bookings: s.bookings.map((b) =>
        b.id === bookingId && b.status === "deposit_pending" ? { ...b, status: "confirmed" } : b,
      ),
    }));
    return Promise.resolve();
  },

  setBookingColor(bookingId, color) {
    setState((s) => ({
      bookings: s.bookings.map((b) => (b.id === bookingId ? { ...b, color } : b)),
    }));
    return Promise.resolve();
  },

  deleteBooking(bookingId) {
    setState((s) => ({
      bookings: s.bookings.filter((b) => b.id !== bookingId),
      documents: s.documents.filter((d) => d.bookingId !== bookingId),
    }));
    return Promise.resolve();
  },

  addDocuments(bookingId, files) {
    const uploadedAt = new Date().toISOString();
    const added: BookingDocument[] = files.map((file) => {
      const id = uuidv7();
      return { id, bookingId, ...file, storageKey: `local/${bookingId}/${id}`, uploadedAt };
    });
    setState((s) => ({ documents: [...s.documents, ...added] }));
    return Promise.resolve();
  },

  removeDocument(documentId) {
    setState((s) => ({ documents: s.documents.filter((d) => d.id !== documentId) }));
    return Promise.resolve();
  },

  createExpense(propertyId, input) {
    const expense: Expense = { id: uuidv7(), propertyId, ...input };
    setState((s) => ({ expenses: [...s.expenses, expense] }));
    return Promise.resolve(expense);
  },

  toggleExpensePending(expenseId) {
    setState((s) => ({
      expenses: s.expenses.map((e) => (e.id === expenseId ? { ...e, pending: !e.pending } : e)),
    }));
    return Promise.resolve();
  },

  deleteExpense(expenseId) {
    setState((s) => ({ expenses: s.expenses.filter((e) => e.id !== expenseId) }));
    return Promise.resolve();
  },
};

function upsert<T extends { id: string }>(items: readonly T[], item: T): T[] {
  return items.some((x) => x.id === item.id)
    ? items.map((x) => (x.id === item.id ? item : x))
    : [...items, item];
}
