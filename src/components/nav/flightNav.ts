import { DocumentIcon, PlaneIcon } from "@/components/icons";

/** The Flight Reservation destinations, shared by the header dropdown and the card tabs. */
export const FLIGHT_NAV = [
  { label: "Flight Order Form", href: "/flight-reservation", Icon: PlaneIcon },
  { label: "Flight Bookings", href: "/flight-reservation/bookings", Icon: DocumentIcon },
] as const;

export type FlightNavKey = (typeof FLIGHT_NAV)[number]["label"];
