"use server";

import { prisma } from "@/lib/prisma";

export type PartyMasterItem = { id: string; partyName: string };

export async function listPartyMasters(): Promise<PartyMasterItem[]> {
  const parties = await prisma.partyMaster.findMany({ orderBy: { partyName: "asc" } });
  return parties.map((p) => ({ id: p.id, partyName: p.partyName }));
}

export type AddPartyMasterResult =
  | { success: true; party: PartyMasterItem }
  | { success: false; error: string };

export async function addPartyMaster(rawName: string): Promise<AddPartyMasterResult> {
  const partyName = rawName.trim();
  if (!partyName) {
    return { success: false, error: "Party name is required." };
  }
  if (partyName.length > 100) {
    return { success: false, error: "Party name is too long." };
  }

  const existing = await prisma.partyMaster.findFirst({
    where: { partyName: { equals: partyName, mode: "insensitive" } },
  });
  if (existing) {
    return { success: false, error: "Party name already exists." };
  }

  try {
    const created = await prisma.partyMaster.create({ data: { partyName } });
    return { success: true, party: { id: created.id, partyName: created.partyName } };
  } catch (err) {
    console.error("Failed to add party name:", err);
    return { success: false, error: "We couldn't add this party name. Please try again." };
  }
}
