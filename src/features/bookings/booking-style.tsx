import {
  BOOKING_COLORS,
  OWNER_USE_HEX,
  pendingStripeTone,
  textColorOn,
  type BookingColor,
} from "@/domain/colors";
import type { Booking, BookingStatus } from "@/domain/model";

/** Literal class names so Tailwind can see them. */
export const BOOKING_BG: Record<BookingColor, string> = {
  sea: "bg-booking-sea",
  ocean: "bg-booking-ocean",
  lifeguard: "bg-booking-lifeguard",
  sand: "bg-booking-sand",
  plum: "bg-booking-plum",
  raspberry: "bg-booking-raspberry",
  olive: "bg-booking-olive",
  sky: "bg-booking-sky",
};

/** Bar fill for a booking: palette color, + stripes if the deposit is pending; owner use is fixed. */
export function bookingBarClass(booking: Pick<Booking, "status" | "color">): string {
  if (booking.status === "owner_use") return "stripes-owner";
  const fill = BOOKING_BG[booking.color];
  if (booking.status !== "deposit_pending") return fill;
  return pendingStripeTone(BOOKING_COLORS[booking.color].hex) === "dark"
    ? `${fill} stripes-pending-dark`
    : `${fill} stripes-pending`;
}

export function bookingTextColor(booking: Pick<Booking, "status" | "color">): string {
  return booking.status === "owner_use"
    ? "#FFFFFF"
    : textColorOn(BOOKING_COLORS[booking.color].hex);
}

export function bookingHex(booking: Pick<Booking, "status" | "color">): string {
  return booking.status === "owner_use" ? OWNER_USE_HEX : BOOKING_COLORS[booking.color].hex;
}

export const STATUS_LABEL: Record<BookingStatus, string> = {
  confirmed: "Confirmada",
  deposit_pending: "Falta seña",
  owner_use: "Uso propio",
};

export const STATUS_CHIP: Record<BookingStatus, string> = {
  confirmed: "bg-positive-bg text-positive-fg",
  deposit_pending: "bg-pending-chip text-warning-fg",
  owner_use: "bg-neutral-chip text-neutral-chip-fg",
};

export function StatusChip({ status }: { status: BookingStatus }) {
  return (
    <span className={`rounded-full px-2.5 py-[5px] text-xs font-semibold ${STATUS_CHIP[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
