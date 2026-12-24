import type { Repository } from "./repository";
import {
  confirmDocumentUploadsAction,
  prepareDocumentUploadsAction,
  createExpenseAction,
  deleteBookingAction,
  deleteExpenseAction,
  markDepositPaidAction,
  removeDocumentAction,
  saveBookingAction,
  setBookingColorAction,
  toggleExpensePendingAction,
  updateContactAction,
} from "./server/actions";
import {
  deleteEventAction,
  registerEventExpenseAction,
  saveEventAction,
  setEventDoneAction,
} from "./server/event-actions";
import { recordPaymentAction, removePaymentAction } from "./server/payment-actions";

/** Repository backed by Server Actions (Neon + Drizzle). */
export const serverRepository: Repository = {
  saveBooking: (args) => saveBookingAction(args),
  markDepositPaid: (bookingId) => markDepositPaidAction(bookingId),
  recordPayment: (bookingId, input) => recordPaymentAction(bookingId, input),
  removePayment: (paymentId) => removePaymentAction(paymentId),
  setBookingColor: (bookingId, color) => setBookingColorAction(bookingId, color),
  deleteBooking: (bookingId) => deleteBookingAction(bookingId),
  updateContact: ({ propertyId, contactId, input }) =>
    updateContactAction(propertyId, contactId, input),
  uploadDocuments: async (bookingId, type, files) => {
    const declared = files.map((file) => ({
      type,
      fileName: file.name,
      size: file.size,
      contentType: file.type,
    }));
    const prepared = await prepareDocumentUploadsAction(bookingId, declared);
    if (!prepared.ok) return prepared;

    // Straight from the browser to storage, in parallel; failures are reported per file.
    const results = await Promise.all(
      prepared.value.map(async (upload, i) => {
        const file = files[i];
        if (!file) return false;
        try {
          const response = await fetch(upload.url, {
            method: "PUT",
            headers: upload.headers,
            body: file,
          });
          return response.ok;
        } catch {
          return false;
        }
      }),
    );
    const uploaded = prepared.value.flatMap((upload, i) => {
      const meta = declared[i];
      return results[i] && meta ? [{ id: upload.id, ...meta }] : [];
    });
    const failed = files.filter((_, i) => !results[i]).map((f) => f.name);
    if (uploaded.length === 0) {
      return { ok: false, error: `No se pudo subir ${failed.join(", ")}. Probá de nuevo.` };
    }
    const confirmed = await confirmDocumentUploadsAction(bookingId, uploaded);
    if (confirmed.ok && failed.length > 0) {
      return { ok: false, error: `No se pudo subir ${failed.join(", ")}. Probá de nuevo.` };
    }
    return confirmed;
  },
  removeDocument: (documentId) => removeDocumentAction(documentId),
  createExpense: (propertyId, input) => createExpenseAction(propertyId, input),
  toggleExpensePending: (expenseId) => toggleExpensePendingAction(expenseId),
  deleteExpense: (expenseId) => deleteExpenseAction(expenseId),
  saveEvent: (args) => saveEventAction(args),
  setEventDone: (eventId, done) => setEventDoneAction(eventId, done),
  deleteEvent: (eventId) => deleteEventAction(eventId),
  registerEventExpense: (eventId, input) => registerEventExpenseAction(eventId, input),
};
