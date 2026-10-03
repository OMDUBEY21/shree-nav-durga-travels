import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** B. Date as the UTC-midnight key used for bookings and the per-date lock row. */
export function bookingDateKey(value: string | Date): Date {
  const iso = typeof value === "string" ? value.slice(0, 10) : value.toISOString().slice(0, 10);
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Next Order No. for a B. Date: active orders are always 1..n, so it is n + 1. Display only. */
export async function previewOrderNo(bookingDate: Date): Promise<string> {
  const count = await prisma.booking.count({ where: { bookingDate } });
  return String(count + 1);
}

/**
 * Serialises all create/delete/renumber work for one B. Date. The upsert takes a
 * row lock on that date's OrderSequence row; other transactions for the same
 * date wait until this one commits. Must be called inside a transaction.
 */
export async function lockBookingDate(tx: Prisma.TransactionClient, bookingDate: Date): Promise<void> {
  await tx.$queryRaw`
    INSERT INTO "OrderSequence" ("bookingDate", "lastSeq") VALUES (${bookingDate}, 0)
    ON CONFLICT ("bookingDate") DO UPDATE SET "lastSeq" = "OrderSequence"."lastSeq"
    RETURNING "lastSeq"`;
}

/**
 * Reserves the next Order No. for a B. Date inside the caller's transaction.
 * Because active numbers are kept gap-free, the next one is the active count + 1.
 */
export async function reserveOrderNo(tx: Prisma.TransactionClient, bookingDate: Date): Promise<string> {
  await lockBookingDate(tx, bookingDate);
  const count = await tx.booking.count({ where: { bookingDate } });
  const next = count + 1;
  await tx.orderSequence.update({ where: { bookingDate }, data: { lastSeq: next } });
  return String(next);
}

/**
 * Renumbers the active bookings of one B. Date to 1..n in creation order, after a
 * delete. Only that date is touched. Must run inside the same transaction as the delete.
 * Returns the bookings whose numbers changed or are on this date.
 */
export async function renumberBookingDate(
  tx: Prisma.TransactionClient,
  bookingDate: Date
): Promise<{ id: string; orderNo: string }[]> {
  await lockBookingDate(tx, bookingDate);
  const active = await tx.booking.findMany({
    where: { bookingDate },
    orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
    select: { id: true, orderNo: true },
  });

  const changes = active
    .map((b, index) => ({ id: b.id, from: b.orderNo, to: String(index + 1) }))
    .filter((c) => c.from !== c.to);

  // Two phases so a row can take a number another row is about to vacate.
  for (const c of changes) {
    await tx.booking.update({ where: { id: c.id }, data: { orderNo: `tmp-${c.id}` } });
  }
  for (const c of changes) {
    await tx.booking.update({ where: { id: c.id }, data: { orderNo: c.to } });
  }

  await tx.orderSequence.update({ where: { bookingDate }, data: { lastSeq: active.length } });
  return active.map((b, index) => ({ id: b.id, orderNo: String(index + 1) }));
}
