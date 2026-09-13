"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateUniqueOrderNo } from "@/lib/orderNo";
import { bookingFormSchema, type BookingFormValues } from "@/lib/validation";

export type SubmitBookingResult =
  | { success: true; orderNo: string }
  | { success: false; error: string; fieldErrors?: Record<string, string> };

export async function getNewOrderNo(): Promise<string> {
  return generateUniqueOrderNo();
}

function resolveClass(value: string, other: string | undefined): string {
  return value === "Other" ? other?.trim() || "Other" : value;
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

  const bookingData = {
    bookingDate: new Date(data.bookingDate),
    advance: data.advance ?? null,

    outTrainNoName: data.outTrainNoName,
    outDateOfJourney: new Date(data.outDateOfJourney),
    outClass: resolveClass(data.outClass, data.outClassOther),
    outBerths: data.outBerths ?? null,
    outStationFrom: data.outStationFrom,
    outStationTo: data.outStationTo,
    outBoardingAt: data.outBoardingAt || null,
    outReservationUpto: data.outReservationUpto || null,

    hasReturn: data.hasReturn,
    retTrainNoName: data.hasReturn ? data.retTrainNoName : null,
    retDateOfJourney:
      data.hasReturn && data.retDateOfJourney ? new Date(data.retDateOfJourney) : null,
    retClass: data.hasReturn ? resolveClass(data.retClass ?? "", data.retClassOther) : null,
    retStationFrom: data.hasReturn ? data.retStationFrom : null,
    retStationTo: data.hasReturn ? data.retStationTo : null,
    retBoardingAt: data.hasReturn ? data.retBoardingAt || null : null,

    applicantName: data.applicantName,
    applicantAddress: data.applicantAddress,
    applicantMobile: data.applicantMobile,

    consentAgreed: data.consentAgreed,
    consentName: data.consentName,
  };

  const passengers = data.passengers.map((p) => ({
    name: p.name,
    age: p.age,
    gender: p.gender,
  }));

  let orderNo = data.orderNo;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await prisma.booking.create({
        data: {
          orderNo,
          ...bookingData,
          passengers: { create: passengers },
        },
      });
      return { success: true, orderNo };
    } catch (err) {
      const isUniqueClash =
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002" &&
        (err.meta?.target as string[] | undefined)?.includes("orderNo");

      if (isUniqueClash) {
        orderNo = await generateUniqueOrderNo();
        continue;
      }

      console.error("Failed to save booking:", err);
      return {
        success: false,
        error:
          "We couldn't save your booking right now. Please check your details and try again.",
      };
    }
  }

  return {
    success: false,
    error: "We couldn't generate a unique order number. Please try again.",
  };
}
