import type { Repository } from "./repository";
import {
  addDocumentsAction,
  createExpenseAction,
  deleteBookingAction,
  deleteExpenseAction,
  markDepositPaidAction,
  removeDocumentAction,
  saveBookingAction,
  setBookingColorAction,
  toggleExpensePendingAction,
} from "./server/actions";

/** Repository backed by Server Actions (Neon + Drizzle). */
export const serverRepository: Repository = {
  saveBooking: (args) => saveBookingAction(args),
  markDepositPaid: (bookingId) => markDepositPaidAction(bookingId),
  setBookingColor: (bookingId, color) => setBookingColorAction(bookingId, color),
  deleteBooking: (bookingId) => deleteBookingAction(bookingId),
  addDocuments: (bookingId, files) => addDocumentsAction(bookingId, files),
  removeDocument: (documentId) => removeDocumentAction(documentId),
  createExpense: (propertyId, input) => createExpenseAction(propertyId, input),
  toggleExpensePending: (expenseId) => toggleExpensePendingAction(expenseId),
  deleteExpense: (expenseId) => deleteExpenseAction(expenseId),
};
