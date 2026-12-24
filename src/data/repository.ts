import type { BookingInput, BookingSaveError } from "@/domain/booking-input";
import type { BookingColor } from "@/domain/colors";
import type { ContactInput } from "@/domain/contact-input";
import type {
  Booking,
  Contact,
  DocumentType,
  Expense,
  ExpenseInput,
  EventExpenseInput,
  HouseEventInput,
  PaymentInput,
} from "@/domain/model";

export type Result<T, E = never> = { ok: true; value: T } | { ok: false; error: E };

/**
 * Write side of the data layer. Every method is async so the local implementation (stage 3)
 * can be swapped for Drizzle + Server Actions (stage 4) without touching the UI.
 * Reads are exposed as hooks in `src/data/hooks.ts`; screens pass data down as props.
 */
export type Repository = {
  saveBooking(args: {
    propertyId: string;
    bookingId?: string;
    input: BookingInput;
  }): Promise<Result<Booking, BookingSaveError>>;
  markDepositPaid(bookingId: string): Promise<void>;
  /** Money received for the balance; fails with a message when it's more than what's owed. */
  recordPayment(bookingId: string, input: PaymentInput): Promise<Result<void, string>>;
  removePayment(paymentId: string): Promise<void>;
  setBookingColor(bookingId: string, color: BookingColor): Promise<void>;
  deleteBooking(bookingId: string): Promise<void>;

  /** Uploads files straight to storage and saves the ones that check out. */
  uploadDocuments(
    bookingId: string,
    type: DocumentType,
    files: File[],
  ): Promise<Result<{ saved: number }, string>>;
  removeDocument(documentId: string): Promise<void>;

  /** Edits a guest; fails with a message when the name is taken or the input is invalid. */
  updateContact(args: {
    propertyId: string;
    contactId: string;
    input: ContactInput;
  }): Promise<Result<Contact, string>>;

  createExpense(propertyId: string, input: ExpenseInput): Promise<Expense>;
  toggleExpensePending(expenseId: string): Promise<void>;
  deleteExpense(expenseId: string): Promise<void>;

  /** Creates or, with `eventId`, edits an event; fails with a message when something's missing. */
  saveEvent(args: {
    propertyId: string;
    eventId?: string;
    input: HouseEventInput;
  }): Promise<Result<void, string>>;
  setEventDone(eventId: string, done: boolean): Promise<void>;
  deleteEvent(eventId: string): Promise<void>;
  /** Turns the event into an expense; fails with a message when it already has one. */
  registerEventExpense(eventId: string, input: EventExpenseInput): Promise<Result<void, string>>;
};
