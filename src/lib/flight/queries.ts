import { prisma } from "@/lib/prisma";
import type { FlightLookups } from "@/lib/flight/constants";

export async function getFlightLookups(): Promise<FlightLookups> {
  const rows = await prisma.flightLookup.findMany({
    where: { active: true },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
  });
  const values = (category: string) => rows.filter((r) => r.category === category).map((r) => r.value);
  return {
    source: values("SOURCE"),
    fareType: values("FARE_TYPE"),
    salutation: values("SALUTATION"),
    paymentType: values("PAYMENT_TYPE"),
  };
}

/** Airlines typed on earlier orders. Access has no airline list, so none is invented. */
export async function getKnownAirlines(): Promise<string[]> {
  const rows = await prisma.flightOrder.findMany({
    distinct: ["airline"],
    select: { airline: true },
    orderBy: { airline: "asc" },
  });
  return rows.map((r) => r.airline);
}

/** Expected next order ID, for display only; the database assigns the real one. */
export async function getNextOrderIdPreview(): Promise<number> {
  const last = await prisma.flightOrder.aggregate({ _max: { id: true } });
  return (last._max.id ?? 0) + 1;
}

/** ISO 3166 country names from the runtime's own locale data, for the passport country suggestions. */
export function getCountryNames(): string[] {
  const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
  const excluded = new Set(["AC", "CP", "CQ", "DG", "EA", "EU", "EZ", "IC", "QO", "TA", "UN", "XA", "XB", "ZZ", "AN", "BU", "CS", "DD", "FX", "NT", "SU", "TP", "YD", "YU", "ZR"]);
  const found = new Set<string>();
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (const a of letters) {
    for (const b of letters) {
      const code = a + b;
      const name = excluded.has(code) ? undefined : names.of(code);
      if (name) found.add(name);
    }
  }
  return [...found].sort((x, y) => x.localeCompare(y));
}
