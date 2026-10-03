import type { Booking, Passenger } from "@prisma/client";
import type { BookingStatusValue } from "@/lib/validation";

export type BookingListItem = {
  id: string;
  orderNo: string;
  status: BookingStatusValue;
  bookingDate: string;
  advance: string | null;
  dueAmount: string | null;
  dueConfirmed: boolean;
  dueConfirmedAt: string | null;
  paymentMode: string | null;
  partyName: string | null;
  farePerAdultPax: string | null;
  farePerChildPax: string | null;
  serviceChargePerPax: string | null;

  outTrainNoName: string;
  outDateOfJourney: string;
  outIssueDate: string | null;
  outClass: string;
  outBerths: number | null;
  outStationFrom: string;
  outStationTo: string;
  outBoardingAt: string | null;
  outReservationUpto: string | null;
  bookingType: string;
  journeyRequirements: string | null;

  hasReturn: boolean;
  retTrainNoName: string | null;
  retDateOfJourney: string | null;
  retIssueDate: string | null;
  retClass: string | null;
  retStationFrom: string | null;
  retStationTo: string | null;
  retBoardingAt: string | null;

  applicantName: string;
  applicantAddress: string;
  applicantMobile: string;

  consentName: string;
  submittedAt: string;

  passengerRequirements: string | null;
  passengers: {
    id: string;
    name: string;
    age: number;
    gender: string;
    birthOpt: boolean | null;
    choice: string | null;
    otherDetails: string | null;
  }[];

  issueDate: string | null;
  pnrNumber: string | null;
  ticketAmount: string | null;
  cancellationRemarks: string | null;

  updatedAt: string;
};

export function mapBookingToListItem(
  b: Booking & { passengers: Passenger[] }
): BookingListItem {
  return {
    id: b.id,
    orderNo: b.orderNo,
    status: b.status as BookingStatusValue,
    bookingDate: b.bookingDate.toISOString(),
    advance: b.advance ? b.advance.toString() : null,
    dueAmount: b.dueAmount ? b.dueAmount.toString() : null,
    dueConfirmed: b.dueConfirmed,
    dueConfirmedAt: b.dueConfirmedAt ? b.dueConfirmedAt.toISOString() : null,
    paymentMode: b.paymentMode,
    farePerAdultPax: b.farePerAdultPax ? b.farePerAdultPax.toString() : null,
    farePerChildPax: b.farePerChildPax ? b.farePerChildPax.toString() : null,
    serviceChargePerPax: b.serviceChargePerPax ? b.serviceChargePerPax.toString() : null,
    partyName: b.partyName,

    outTrainNoName: b.outTrainNoName,
    outDateOfJourney: b.outDateOfJourney.toISOString(),
    outIssueDate: b.outIssueDate ? b.outIssueDate.toISOString() : null,
    outClass: b.outClass,
    outBerths: b.outBerths,
    outStationFrom: b.outStationFrom,
    outStationTo: b.outStationTo,
    outBoardingAt: b.outBoardingAt,
    outReservationUpto: b.outReservationUpto,
    bookingType: b.bookingType,
    journeyRequirements: b.journeyRequirements,

    hasReturn: b.hasReturn,
    retTrainNoName: b.retTrainNoName,
    retDateOfJourney: b.retDateOfJourney ? b.retDateOfJourney.toISOString() : null,
    retIssueDate: b.retIssueDate ? b.retIssueDate.toISOString() : null,
    retClass: b.retClass,
    retStationFrom: b.retStationFrom,
    retStationTo: b.retStationTo,
    retBoardingAt: b.retBoardingAt,

    applicantName: b.applicantName,
    applicantAddress: b.applicantAddress,
    applicantMobile: b.applicantMobile,

    consentName: b.consentName,
    submittedAt: b.submittedAt.toISOString(),

    passengerRequirements: b.passengerRequirements,
    passengers: b.passengers.map((p) => ({
      id: p.id,
      name: p.name,
      age: p.age,
      gender: p.gender,
      birthOpt: p.birthOpt,
      choice: p.choice,
      otherDetails: p.otherDetails,
    })),

    issueDate: b.issueDate ? b.issueDate.toISOString() : null,
    pnrNumber: b.pnrNumber,
    ticketAmount: b.ticketAmount ? b.ticketAmount.toString() : null,
    cancellationRemarks: b.cancellationRemarks,

    updatedAt: b.updatedAt.toISOString(),
  };
}
