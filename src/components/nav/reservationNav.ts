import { EditSquareIcon, TicketIcon } from "@/components/icons";

/** The Train Reservation destinations, shared by the header dropdown and the card tabs. */
export const RESERVATION_NAV = [
  { label: "Reservation Order Form", href: "/", Icon: EditSquareIcon },
  { label: "My Bookings", href: "/my-bookings", Icon: TicketIcon },
] as const;

export type ReservationNavKey = (typeof RESERVATION_NAV)[number]["label"];
