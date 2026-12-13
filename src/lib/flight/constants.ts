/** The Access Flight Order form has nine passenger slots (Pax 1 to Pax 9). */
export const MAX_FLIGHT_PASSENGERS = 9;
/** The Access Pax Details form has ten (R Pax 1 to R Pax 10). */
export const MAX_REGISTER_MEMBERS = 10;

export const DR_CR = ["DR", "CR"] as const;
export const DR_CR_LABELS: Record<(typeof DR_CR)[number], string> = { DR: "Dr", CR: "Cr" };

export type FlightLookups = {
  source: string[];
  fareType: string[];
  salutation: string[];
  paymentType: string[];
};

/** "Today" in the user's own time zone, as YYYY-MM-DD. */
export function localToday(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function formatFlightDate(iso: string): string {
  if (!iso) return "—";
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function buildSector(from: string, to: string): string {
  const a = from.trim().toUpperCase();
  const b = to.trim().toUpperCase();
  return a && b ? `${a} – ${b}` : "";
}
