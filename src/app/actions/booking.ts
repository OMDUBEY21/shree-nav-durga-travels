"use server";

import { prisma } from "@/lib/prisma";
import { bookingDateKey, previewOrderNo, reserveOrderNo } from "@/lib/orderNo";
import { buildBookingData, bookingPassengersData } from "@/lib/bookingData";
import { bookingFormSchema, type BookingFormValues } from "@/lib/validation";

export type SubmitBookingResult =
  | { success: true; orderNo: string }
  | { success: false; error: string; fieldErrors?: Record<string, string> };

/** Next Order No. for a B. Date, shown in the form before submit. The server still assigns the final one. */
export async function getOrderNoPreview(bookingDate: string): Promise<string> {
  return previewOrderNo(bookingDateKey(bookingDate));
}

export async function submitBooking(
  raw: BookingFormValues
): Promise<SubmitBookingResult> {
  const parsed = bookingFormSchema.safeParse(raw);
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
  const bookingData = buildBookingData(data);
  const passengers = bookingPassengersData(data);

  try {
    const created = await prisma.$transaction(async (tx) => {
      const orderNo = await reserveOrderNo(tx, bookingData.bookingDate);
      return tx.booking.create({
        data: {
          ...bookingData,
          orderNo,
          passengers: { create: passengers },
        },
      });
    });
    return { success: true, orderNo: created.orderNo };
  } catch (err) {
    console.error("Failed to save booking:", err);
    return {
      success: false,
      error:
        "We couldn't save your booking right now. Please check your details and try again.",
    };
  }
}
