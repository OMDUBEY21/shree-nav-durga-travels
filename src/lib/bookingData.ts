import type { BookingEditValues, MyBookingsJourneyValues, BookingFormInput } from "@/lib/validation";
import type { BookingListItem } from "@/lib/bookingMapper";

export function resolveClass(value: string, other: string | undefined): string {
  return value === "Other" ? other?.trim() || "Other" : value;
}

/** Maps validated form fields (create or edit) onto the Prisma Booking scalar fields. */
export function buildBookingData(data: BookingEditValues) {
  return {
    bookingDate: new Date(data.bookingDate),
    advance: data.advance ?? null,
    dueAmount: data.dueAmount ?? null,
    // Only present on the public booking form; the admin edit form never
    // sends this key, so leaving it `undefined` preserves the existing value.
    partyName: data.partyName === undefined ? undefined : data.partyName || null,
    paymentMode: data.paymentMode === undefined ? undefined : data.paymentMode || null,
    farePerAdultPax: data.farePerAdultPax,
    farePerChildPax: data.farePerChildPax,
    serviceChargePerPax: data.serviceChargePerPax,

    outTrainNoName: data.outTrainNoName,
    outDateOfJourney: new Date(data.outDateOfJourney),
    outIssueDate: data.outIssueDate ? new Date(data.outIssueDate) : null,
    outClass: resolveClass(data.outClass, data.outClassOther),
    outBerths: data.outBerths ?? null,
    outStationFrom: data.outStationFrom,
    outStationTo: data.outStationTo,
    outBoardingAt: data.outBoardingAt || null,
    outReservationUpto: data.outReservationUpto || null,
    bookingType: data.bookingType,
    journeyRequirements: data.journeyRequirements || null,

    hasReturn: data.hasReturn,
    retTrainNoName: data.hasReturn ? data.retTrainNoName : null,
    retDateOfJourney:
      data.hasReturn && data.retDateOfJourney ? new Date(data.retDateOfJourney) : null,
    retIssueDate: data.hasReturn && data.retIssueDate ? new Date(data.retIssueDate) : null,
    retClass: data.hasReturn ? resolveClass(data.retClass ?? "", data.retClassOther) : null,
    retStationFrom: data.hasReturn ? data.retStationFrom : null,
    retStationTo: data.hasReturn ? data.retStationTo : null,
    retBoardingAt: data.hasReturn ? data.retBoardingAt || null : null,

    applicantName: data.applicantName,
    applicantAddress: data.applicantAddress,
    applicantMobile: data.applicantMobile,

    consentName: data.consentName,

    passengerRequirements: data.passengerRequirements || null,
  };
}

export function bookingPassengersData(data: BookingEditValues | MyBookingsJourneyValues) {
  return data.passengers.map((p) => ({
    name: p.name,
    age: p.age,
    gender: p.gender,
    birthOpt: p.birthOpt === "YES" ? true : p.birthOpt === "NO" ? false : null,
    choice: p.choice ?? null,
    otherDetails: p.choice === "Others" ? p.otherDetails || null : null,
  }));
}

/** Maps the My Bookings journey/passenger/applicant edit onto the Prisma Booking scalar fields. */
export function buildMyBookingsJourneyData(data: MyBookingsJourneyValues) {
  return {
    bookingDate: new Date(data.bookingDate),
    advance: data.advance,
    partyName: data.partyName || null,
    paymentMode: data.paymentMode || null,
    farePerAdultPax: data.farePerAdultPax,
    farePerChildPax: data.farePerChildPax,
    serviceChargePerPax: data.serviceChargePerPax,

    outTrainNoName: data.outTrainNoName,
    outDateOfJourney: new Date(data.outDateOfJourney),
    outIssueDate: data.outIssueDate ? new Date(data.outIssueDate) : null,
    outClass: resolveClass(data.outClass, data.outClassOther),
    outBerths: data.outBerths ?? null,
    outStationFrom: data.outStationFrom,
    outStationTo: data.outStationTo,
    outBoardingAt: data.outBoardingAt || null,
    outReservationUpto: data.outReservationUpto || null,
    bookingType: data.bookingType,
    journeyRequirements: data.journeyRequirements || null,

    hasReturn: data.hasReturn,
    retTrainNoName: data.hasReturn ? data.retTrainNoName : null,
    retDateOfJourney:
      data.hasReturn && data.retDateOfJourney ? new Date(data.retDateOfJourney) : null,
    retIssueDate: data.hasReturn && data.retIssueDate ? new Date(data.retIssueDate) : null,
    retClass: data.hasReturn ? resolveClass(data.retClass ?? "", data.retClassOther) : null,
    retStationFrom: data.hasReturn ? data.retStationFrom : null,
    retStationTo: data.hasReturn ? data.retStationTo : null,
    retBoardingAt: data.hasReturn ? data.retBoardingAt || null : null,

    applicantName: data.applicantName,
    applicantAddress: data.applicantAddress,
    applicantMobile: data.applicantMobile,

    consentName: data.consentName,
  };
}

/**
 * Adapts a persisted booking (as read back from the DB via mapBookingToListItem)
 * into the shape PrintOrderForm/PrintReservationForm expect, so My Bookings can
 * reuse those print components and usePrintOutput() unmodified. Only used at the
 * print boundary — the real validation already happened when the booking was
 * created/edited, so this is a straight data reshape, not a validation step.
 */
export function toPrintFormData(b: BookingListItem): BookingFormInput {
  const dateOnly = (iso: string | null) => (iso ? iso.slice(0, 10) : "");
  return {
    orderNo: b.orderNo,
    bookingDate: dateOnly(b.bookingDate),
    advance: b.advance ?? "",
    dueAmount: "",
    paymentMode: (b.paymentMode ?? "") as BookingFormInput["paymentMode"],
    partyName: b.partyName ?? "",

    farePerAdultPax: b.farePerAdultPax ?? "",
    farePerChildPax: b.farePerChildPax ?? "",
    serviceChargePerPax: b.serviceChargePerPax ?? "",

    outTrainNoName: b.outTrainNoName,
    outDateOfJourney: dateOnly(b.outDateOfJourney),
    outIssueDate: dateOnly(b.outIssueDate),
    outClass: b.outClass as BookingFormInput["outClass"],
    outClassOther: "",
    outBerths: b.outBerths ?? "",
    outStationFrom: b.outStationFrom,
    outStationTo: b.outStationTo,
    outBoardingAt: b.outBoardingAt ?? "",
    outReservationUpto: b.outReservationUpto ?? "",
    bookingType: b.bookingType as BookingFormInput["bookingType"],
    journeyRequirements: b.journeyRequirements ?? "",

    passengers: b.passengers.map((p) => ({
      name: p.name,
      age: p.age,
      gender: p.gender as "M" | "F" | "T",
      isChild: p.age >= 5 && p.age <= 11,
      birthOpt: p.birthOpt === true ? "YES" : p.birthOpt === false ? "NO" : undefined,
      choice: (p.choice ?? undefined) as BookingFormInput["passengers"][number]["choice"],
      otherDetails: p.otherDetails ?? "",
    })),
    passengerRequirements: "",

    hasReturn: b.hasReturn,
    retTrainNoName: b.retTrainNoName ?? "",
    retDateOfJourney: dateOnly(b.retDateOfJourney),
    retIssueDate: dateOnly(b.retIssueDate),
    retClass: (b.retClass ?? undefined) as BookingFormInput["retClass"],
    retClassOther: "",
    retStationFrom: b.retStationFrom ?? "",
    retStationTo: b.retStationTo ?? "",
    retBoardingAt: b.retBoardingAt ?? "",

    applicantName: b.applicantName,
    applicantAddress: b.applicantAddress,
    applicantMobile: b.applicantMobile,

    consentName: b.consentName,
  };
}
