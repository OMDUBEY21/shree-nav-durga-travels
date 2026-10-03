"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isAuthenticated } from "@/lib/auth";
import { buildBookingData, bookingPassengersData } from "@/lib/bookingData";
import { mapBookingToListItem, type BookingListItem } from "@/lib/bookingMapper";
import { bookingEditSchema, type BookingEditValues } from "@/lib/validation";

export type UpdateBookingResult =
  | { success: true; booking: BookingListItem }
  | { success: false; error: string; fieldErrors?: Record<string, string> };

export async function updateBooking(
  id: string,
  raw: BookingEditValues
): Promise<UpdateBookingResult> {
  if (!(await isAuthenticated())) {
    return { success: false, error: "You have been signed out. Please log in again." };
  }

  const parsed = bookingEditSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      if (!fieldErrors[path]) fieldErrors[path] = issue.message;
    }
    return {
      success: false,
      error: "Please correct the highlighted fields and try again.",
      fieldErrors,
    };
  }

  const data = parsed.data;

  try {
    const updated = await prisma.booking.update({
      where: { id },
      data: {
        orderNo: data.orderNo,
        ...buildBookingData(data),
        passengers: {
          deleteMany: {},
          create: bookingPassengersData(data),
        },
      },
      include: { passengers: true },
    });
    return { success: true, booking: mapBookingToListItem(updated) };
  } catch (err) {
    const isUniqueClash =
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002" &&
      String(err.meta?.target ?? "").includes("orderNo");

    if (isUniqueClash) {
      return {
        success: false,
        error: "That order number is already in use. Please choose a different one.",
        fieldErrors: { orderNo: "This order number is already taken." },
      };
    }

    console.error("Failed to update booking:", err);
    return {
      success: false,
      error: "We couldn't save these changes. Please try again.",
    };
  }
}

export type DeleteBookingResult = { success: true } | { success: false; error: string };

export async function deleteBooking(id: string): Promise<DeleteBookingResult> {
  if (!(await isAuthenticated())) {
    return { success: false, error: "You have been signed out. Please log in again." };
  }

  try {
    await prisma.booking.delete({ where: { id } });
    return { success: true };
  } catch (err) {
    console.error("Failed to delete booking:", err);
    return { success: false, error: "We couldn't delete this booking. Please try again." };
  }
}
