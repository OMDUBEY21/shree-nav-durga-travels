"use server";

import { prisma } from "@/lib/prisma";
import { buildMyBookingsJourneyData, bookingPassengersData } from "@/lib/bookingData";
import { mapBookingToListItem, type BookingListItem } from "@/lib/bookingMapper";
import { lockBookingDate, renumberBookingDate } from "@/lib/orderNo";
import {
  myBookingsJourneySchema,
  additionalDetailsSchema,
  setBookingStatusSchema,
  type MyBookingsJourneyValues,
  type AdditionalDetailsValues,
  type SetBookingStatusValues,
} from "@/lib/validation";

export type MyBookingsActionResult =
  | { success: true; booking: BookingListItem }
  | { success: false; error: string; fieldErrors?: Record<string, string> };

function fieldErrorsFromZod(issues: { path: PropertyKey[]; message: string }[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const path = issue.path.join(".");
    if (!fieldErrors[path]) fieldErrors[path] = issue.message;
  }
  return fieldErrors;
}

/**
 * Saves Journey/Passenger/Requirements + Advance while status is Pending User
 * Approval or In Progress. Advance is mandatory (rule: no update without it).
 * A save from Pending User Approval moves the booking to In Progress.
 */
export async function saveJourneyChanges(
  id: string,
  raw: MyBookingsJourneyValues
): Promise<MyBookingsActionResult> {
  const parsed = myBookingsJourneySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please correct the highlighted fields and try again.",
      fieldErrors: fieldErrorsFromZod(parsed.error.issues),
    };
  }

  const existing = await prisma.booking.findUnique({ where: { id } });
  if (!existing) {
    return { success: false, error: "This booking could not be found." };
  }
  if (existing.status !== "PENDING_APPROVAL" && existing.status !== "IN_PROGRESS") {
    return {
      success: false,
      error: "This booking is finalized and can no longer be edited.",
    };
  }

  const data = parsed.data;

  try {
    const updated = await prisma.booking.update({
      where: { id },
      data: {
        ...buildMyBookingsJourneyData(data),
        passengers: {
          deleteMany: {},
          create: bookingPassengersData(data),
        },
        status: existing.status === "PENDING_APPROVAL" ? "IN_PROGRESS" : existing.status,
      },
      include: { passengers: true },
    });
    return { success: true, booking: mapBookingToListItem(updated) };
  } catch (err) {
    console.error("Failed to save booking changes:", err);
    return {
      success: false,
      error: "We couldn't save these changes. Please try again.",
    };
  }
}

/**
 * Saves Issue Date / PNR Number / Ticket Amount while status is In Progress.
 * Does not change the status by itself.
 */
export async function saveAdditionalDetails(
  id: string,
  raw: AdditionalDetailsValues
): Promise<MyBookingsActionResult> {
  const parsed = additionalDetailsSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please correct the highlighted fields and try again.",
      fieldErrors: fieldErrorsFromZod(parsed.error.issues),
    };
  }

  const existing = await prisma.booking.findUnique({ where: { id } });
  if (!existing) {
    return { success: false, error: "This booking could not be found." };
  }
  if (existing.status !== "IN_PROGRESS") {
    return {
      success: false,
      error: "Additional details can only be saved while the booking is In Progress.",
    };
  }

  const data = parsed.data;

  try {
    const updated = await prisma.booking.update({
      where: { id },
      data: {
        issueDate: new Date(data.issueDate),
        pnrNumber: data.pnrNumber,
        ticketAmount: data.ticketAmount,
      },
      include: { passengers: true },
    });
    return { success: true, booking: mapBookingToListItem(updated) };
  } catch (err) {
    console.error("Failed to save additional details:", err);
    return {
      success: false,
      error: "We couldn't save these changes. Please try again.",
    };
  }
}

/**
 * Saves the "+Due" popup's New Due Amount. Independent of saveJourneyChanges so
 * the due-payment flow never depends on the rest of the Journey form being valid.
 * Total Advance (shown on the list) is derived as advance + dueAmount, never
 * stored separately.
 */
export async function saveDueAmount(
  id: string,
  dueAmount: string,
  paymentConfirmed: boolean
): Promise<MyBookingsActionResult> {
  if (paymentConfirmed !== true) {
    return { success: false, error: "Please confirm that the due amount has been received before saving." };
  }
  const trimmed = dueAmount.trim();
  const amount = trimmed === "" ? null : Number(trimmed);
  if (amount !== null && (!Number.isFinite(amount) || amount < 0)) {
    return { success: false, error: "Enter a valid non-negative due amount." };
  }

  const existing = await prisma.booking.findUnique({ where: { id } });
  if (!existing) {
    return { success: false, error: "This booking could not be found." };
  }
  if (existing.status !== "PENDING_APPROVAL" && existing.status !== "IN_PROGRESS") {
    return {
      success: false,
      error: "This booking is finalized and can no longer be edited.",
    };
  }
  if (existing.dueConfirmed) {
    return { success: false, error: "This due payment has already been confirmed and is locked." };
  }
  if (amount === null || amount <= 0) {
    return { success: false, error: "Enter the due amount before confirming payment." };
  }

  try {
    const updated = await prisma.booking.update({
      where: { id },
      data: { dueAmount: amount, dueConfirmed: true, dueConfirmedAt: new Date() },
      include: { passengers: true },
    });
    return { success: true, booking: mapBookingToListItem(updated) };
  } catch (err) {
    console.error("Failed to save due amount:", err);
    return {
      success: false,
      error: "We couldn't save this due amount. Please try again.",
    };
  }
}

export type DeleteMyBookingResult =
  | { success: true; renumbered: { id: string; orderNo: string }[] }
  | { success: false; error: string };

/**
 * Deletes a booking from My Bookings and renumbers the remaining bookings for
 * its B. Date to 1..n, in one transaction. Not gated by isAuthenticated() — My
 * Bookings has no login, same as every other action in this file — but
 * restricted to non-finalized bookings so a confirmed/paid record can't be
 * silently lost, mirroring the same status guard used for edits above.
 */
export async function deleteMyBooking(id: string): Promise<DeleteMyBookingResult> {
  const existing = await prisma.booking.findUnique({ where: { id }, select: { bookingDate: true, status: true } });
  if (!existing) {
    return { success: false, error: "This booking could not be found." };
  }
  if (existing.status !== "PENDING_APPROVAL" && existing.status !== "IN_PROGRESS") {
    return {
      success: false,
      error: "This booking is finalized and can no longer be deleted.",
    };
  }

  try {
    const renumbered = await prisma.$transaction(async (tx) => {
      await lockBookingDate(tx, existing.bookingDate);
      await tx.booking.delete({ where: { id } });
      return renumberBookingDate(tx, existing.bookingDate);
    });
    return { success: true, renumbered };
  } catch (err) {
    console.error("Failed to delete booking:", err);
    return { success: false, error: "We couldn't delete this booking. Please try again." };
  }
}

/**
 * Moves a booking from In Progress to Confirmed / Cancelled / Waiting List.
 * Only allowed once Issue Date, PNR Number and Ticket Amount are all set.
 */
export async function setBookingStatus(
  id: string,
  raw: SetBookingStatusValues
): Promise<MyBookingsActionResult> {
  const parsed = setBookingStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please correct the highlighted fields and try again.",
      fieldErrors: fieldErrorsFromZod(parsed.error.issues),
    };
  }

  const existing = await prisma.booking.findUnique({ where: { id } });
  if (!existing) {
    return { success: false, error: "This booking could not be found." };
  }
  if (existing.status !== "IN_PROGRESS") {
    return {
      success: false,
      error: "Only a booking that is In Progress can move to this status.",
    };
  }
  if (!existing.issueDate || !existing.pnrNumber || existing.ticketAmount === null) {
    return {
      success: false,
      error: "Issue Date, PNR Number and Ticket Amount are required before this status can be set.",
    };
  }

  const { status, cancellationRemarks } = parsed.data;

  try {
    const updated = await prisma.booking.update({
      where: { id },
      data: {
        status,
        cancellationRemarks: status === "CANCELLED" ? cancellationRemarks || null : null,
      },
      include: { passengers: true },
    });
    return { success: true, booking: mapBookingToListItem(updated) };
  } catch (err) {
    console.error("Failed to update booking status:", err);
    return {
      success: false,
      error: "We couldn't update the status. Please try again.",
    };
  }
}
