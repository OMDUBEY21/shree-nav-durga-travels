"use server";

import { prisma } from "@/lib/prisma";
import { canUseFlight } from "@/lib/flight/access";
import { buildOrderData, buildPassengerData } from "@/lib/flight/data";
import { getFlightLookups, getNextOrderIdPreview } from "@/lib/flight/queries";
import {
  flightOrderSchema,
  paxRecordSchema,
  type FlightOrderValues,
  type PaxRecordValues,
} from "@/lib/flight/validation";

// Server Actions can be called directly, so every one of them checks access (see lib/flight/access).
// Errors are logged without the submitted values: they contain passport details.

export type FlightActionResult =
  | { success: true; id: number; nextId?: number }
  | { success: false; error: string; fieldErrors?: Record<string, string> };

const SIGNED_OUT = "You have been signed out. Please log in again.";

function invalid(issues: { path: PropertyKey[]; message: string }[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const path = issue.path.map(String).join(".");
    if (!fieldErrors[path]) fieldErrors[path] = issue.message;
  }
  return { success: false as const, error: "Please correct the highlighted fields and try again.", fieldErrors };
}

function logFailure(what: string, err: unknown) {
  const code = err && typeof err === "object" && "code" in err ? String(err.code) : "";
  console.error(what, err instanceof Error ? err.name : "unknown error", code);
}

/** Creates an order (id null) or updates one, with its passengers, in one transaction. */
export async function saveFlightOrder(id: number | null, raw: FlightOrderValues): Promise<FlightActionResult> {
  if (!(await canUseFlight())) return { success: false, error: SIGNED_OUT };

  const parsed = flightOrderSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error.issues);
  const values = parsed.data;

  try {
    // Dropdown values must be ones that exist in the lookup table.
    const lookups = await getFlightLookups();
    const unknown: { path: PropertyKey[]; message: string }[] = [];
    const check = (path: PropertyKey[], value: string, allowed: string[]) => {
      if (value && !allowed.includes(value)) unknown.push({ path, message: "Select a value from the list" });
    };
    check(["source"], values.source, lookups.source);
    check(["fareType"], values.fareType, lookups.fareType);
    check(["paymentType"], values.paymentType, lookups.paymentType);
    check(["returnSource"], values.returnSource, lookups.source);
    check(["returnFareType"], values.returnFareType, lookups.fareType);
    values.passengers.forEach((p, i) => check(["passengers", i, "salutation"], p.salutation, lookups.salutation));
    if (unknown.length) return invalid(unknown);

    const data = buildOrderData(values);
    const passengers = buildPassengerData(values);

    if (id === null) {
      const created = await prisma.flightOrder.create({
        data: { ...data, passengers: { create: passengers } },
        select: { id: true },
      });
      return { success: true, id: created.id, nextId: await getNextOrderIdPreview() };
    }

    await prisma.flightOrder.update({
      where: { id },
      data: { ...data, passengers: { deleteMany: {}, create: passengers } },
      select: { id: true },
    });
    return { success: true, id };
  } catch (err) {
    logFailure("Failed to save flight order:", err);
    return { success: false, error: "We couldn't save this order. Please try again." };
  }
}

export async function deleteFlightOrder(id: number): Promise<FlightActionResult> {
  if (!(await canUseFlight())) return { success: false, error: SIGNED_OUT };
  try {
    // Passengers are removed by the database cascade.
    await prisma.flightOrder.delete({ where: { id } });
    return { success: true, id };
  } catch (err) {
    logFailure("Failed to delete flight order:", err);
    return { success: false, error: "We couldn't delete this order. Please try again." };
  }
}

export type PaxRecordItem = {
  id: number;
  name: string;
  members: { name: string; dob: string; passportNo: string }[];
};

export type PaxSearchResult = { success: true; records: PaxRecordItem[] } | { success: false; error: string };

/** "Find Record": matches the register name, a passenger name or a passport number. */
export async function findPaxRecords(query: string): Promise<PaxSearchResult> {
  if (!(await canUseFlight())) return { success: false, error: SIGNED_OUT };
  const q = String(query ?? "").trim().slice(0, 255);
  const contains = { contains: q, mode: "insensitive" as const };
  try {
    const records = await prisma.flightPaxRecord.findMany({
      where: q
        ? { OR: [{ name: contains }, { members: { some: { OR: [{ name: contains }, { passportNo: contains }] } } }] }
        : undefined,
      include: { members: { orderBy: { position: "asc" } } },
      orderBy: { updatedAt: "desc" },
      take: 50,
    });
    return {
      success: true,
      records: records.map((r) => ({
        id: r.id,
        name: r.name,
        members: r.members.map((m) => ({
          name: m.name,
          dob: m.dob ? m.dob.toISOString().slice(0, 10) : "",
          passportNo: m.passportNo ?? "",
        })),
      })),
    };
  } catch (err) {
    logFailure("Failed to search passenger register:", err);
    return { success: false, error: "We couldn't search the register. Please try again." };
  }
}

export async function savePaxRecord(id: number | null, raw: PaxRecordValues): Promise<FlightActionResult> {
  if (!(await canUseFlight())) return { success: false, error: SIGNED_OUT };

  const parsed = paxRecordSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error.issues);

  const members = parsed.data.members.map((m, index) => ({
    position: index + 1,
    name: m.name,
    dob: m.dob ? new Date(`${m.dob}T00:00:00.000Z`) : null,
    passportNo: m.passportNo || null,
  }));

  try {
    const saved =
      id === null
        ? await prisma.flightPaxRecord.create({
            data: { name: parsed.data.name, members: { create: members } },
            select: { id: true },
          })
        : await prisma.flightPaxRecord.update({
            where: { id },
            data: { name: parsed.data.name, members: { deleteMany: {}, create: members } },
            select: { id: true },
          });
    return { success: true, id: saved.id };
  } catch (err) {
    logFailure("Failed to save passenger record:", err);
    return { success: false, error: "We couldn't save this record. Please try again." };
  }
}

export async function deletePaxRecord(id: number): Promise<FlightActionResult> {
  if (!(await canUseFlight())) return { success: false, error: SIGNED_OUT };
  try {
    await prisma.flightPaxRecord.delete({ where: { id } });
    return { success: true, id };
  } catch (err) {
    logFailure("Failed to delete passenger record:", err);
    return { success: false, error: "We couldn't delete this record. Please try again." };
  }
}
