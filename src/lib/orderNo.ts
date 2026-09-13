import { prisma } from "@/lib/prisma";

/** Format: SNDT + 6 random digits, e.g. SNDT483920 */
function randomOrderNo(): string {
  const digits = Math.floor(100000 + Math.random() * 900000).toString();
  return `SNDT${digits}`;
}

/** Generates an order number guaranteed unique in the database at the time of the check. */
export async function generateUniqueOrderNo(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = randomOrderNo();
    const existing = await prisma.booking.findUnique({
      where: { orderNo: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
  throw new Error("Could not generate a unique order number, please retry.");
}
