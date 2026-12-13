import type { Prisma } from "@prisma/client";
import { buildSector } from "@/lib/flight/constants";
import { computeDueAmount } from "@/lib/flight/money";
import type { FlightOrderInput, FlightOrderValues } from "@/lib/flight/validation";

export type FlightOrderWithPassengers = Prisma.FlightOrderGetPayload<{ include: { passengers: true } }>;

const toDate = (value: string) => (value ? new Date(`${value}T00:00:00.000Z`) : null);
const fromDate = (value: Date | null) => (value ? value.toISOString().slice(0, 10) : "");
const orNull = (value: string) => value || null;

export function buildOrderData(v: FlightOrderValues) {
  return {
    orderDate: toDate(v.orderDate)!,
    bookingDate: toDate(v.bookingDate)!,
    airline: v.airline,
    source: orNull(v.source),
    fromPlace: v.fromPlace,
    toPlace: v.toPlace,
    sector: buildSector(v.fromPlace, v.toPlace),
    travelDate: toDate(v.travelDate)!,
    flightNo: v.flightNo,
    onwardFlightNo: orNull(v.onwardFlightNo),
    fareType: v.fareType,
    adults: v.adults,
    child: v.child,
    infant: v.infant,
    returnDate: v.hasReturn ? toDate(v.returnDate) : null,
    returnFlightNo: v.hasReturn ? orNull(v.returnFlightNo) : null,
    returnSource: v.hasReturn ? orNull(v.returnSource) : null,
    returnFrom: v.hasReturn ? orNull(v.returnFrom) : null,
    returnTo: v.hasReturn ? orNull(v.returnTo) : null,
    returnFareType: v.hasReturn ? orNull(v.returnFareType) : null,
    partyName: orNull(v.partyName),
    address: orNull(v.address),
    mobile: orNull(v.mobile),
    whatsapp: orNull(v.whatsapp),
    fare1: v.fare1 || "0",
    fare2: v.fare2 || "0",
    debitAmount: v.debitAmount,
    creditAmount: v.creditAmount,
    balanceAmount: v.balanceAmount,
    drCr: v.drCr,
    advance: v.advance || "0",
    paymentType: orNull(v.paymentType),
    paymentTo: orNull(v.paymentTo),
    paymentDate: toDate(v.paymentDate),
    paidRs: v.paidRs || "0",
    billNo: orNull(v.billNo),
    dueClearedOn: toDate(v.dueClearedOn),
    remarksJourney: orNull(v.remarksJourney),
    remarksSource: orNull(v.remarksSource),
    remarksPayment: orNull(v.remarksPayment),
  };
}

export function buildPassengerData(v: FlightOrderValues) {
  return v.passengers.map((p, index) => ({
    position: index + 1,
    salutation: orNull(p.salutation),
    name: p.name,
    dob: toDate(p.dob)!,
    pnr: p.pnr,
    ticketNo: p.ticketNo,
    passportNo: orNull(p.passportNo),
    passportIssueDate: toDate(p.passportIssueDate),
    passportExpiryDate: toDate(p.passportExpiryDate),
    passportCountry: orNull(p.passportCountry),
  }));
}

/** A stored order as the form edits it (all text). */
export function toFormValues(o: FlightOrderWithPassengers): FlightOrderInput {
  const hasReturn = [o.returnDate, o.returnFlightNo, o.returnSource, o.returnFrom, o.returnTo, o.returnFareType].some(
    Boolean
  );
  return {
    orderDate: fromDate(o.orderDate),
    bookingDate: fromDate(o.bookingDate),
    airline: o.airline,
    source: o.source ?? "",
    fromPlace: o.fromPlace,
    toPlace: o.toPlace,
    travelDate: fromDate(o.travelDate),
    flightNo: o.flightNo,
    onwardFlightNo: o.onwardFlightNo ?? "",
    fareType: o.fareType,
    adults: o.adults,
    child: o.child,
    infant: o.infant,
    hasReturn,
    returnDate: fromDate(o.returnDate),
    returnFlightNo: o.returnFlightNo ?? "",
    returnSource: o.returnSource ?? "",
    returnFrom: o.returnFrom ?? "",
    returnTo: o.returnTo ?? "",
    returnFareType: o.returnFareType ?? "",
    partyName: o.partyName ?? "",
    address: o.address ?? "",
    mobile: o.mobile ?? "",
    whatsapp: o.whatsapp ?? "",
    passengers: [...o.passengers]
      .sort((a, b) => a.position - b.position)
      .map((p) => ({
        salutation: p.salutation ?? "",
        name: p.name,
        dob: fromDate(p.dob),
        pnr: p.pnr,
        ticketNo: p.ticketNo,
        passportNo: p.passportNo ?? "",
        passportIssueDate: fromDate(p.passportIssueDate),
        passportExpiryDate: fromDate(p.passportExpiryDate),
        passportCountry: p.passportCountry ?? "",
      })),
    fare1: o.fare1.toFixed(2),
    fare2: o.fare2.toFixed(2),
    debitAmount: o.debitAmount.toFixed(2),
    creditAmount: o.creditAmount.toFixed(2),
    balanceAmount: o.balanceAmount.toFixed(2),
    drCr: o.drCr,
    advance: o.advance.toFixed(2),
    paymentType: o.paymentType ?? "",
    paymentTo: o.paymentTo ?? "",
    paymentDate: fromDate(o.paymentDate),
    paidRs: o.paidRs.toFixed(2),
    billNo: o.billNo ?? "",
    dueClearedOn: fromDate(o.dueClearedOn),
    remarksJourney: o.remarksJourney ?? "",
    remarksSource: o.remarksSource ?? "",
    remarksPayment: o.remarksPayment ?? "",
  };
}

export type PaymentStatus = "No Due" | "Due Pending" | "Due Cleared";

/** One row of the bookings list and ledger. Carries no passport or contact details. */
export function toListItem(o: FlightOrderWithPassengers) {
  const fare1 = o.fare1.toFixed(2);
  const advance = o.advance.toFixed(2);
  const due = computeDueAmount(fare1, advance);
  const status: PaymentStatus = o.dueClearedOn ? "Due Cleared" : Number(due) > 0 ? "Due Pending" : "No Due";
  return {
    id: o.id,
    airline: o.airline,
    bookingDate: fromDate(o.bookingDate),
    travelDate: fromDate(o.travelDate),
    flightNo: o.flightNo,
    sector: o.sector,
    fare1,
    advance,
    paidRs: o.paidRs.toFixed(2),
    due,
    debitAmount: o.debitAmount.toFixed(2),
    creditAmount: o.creditAmount.toFixed(2),
    balanceAmount: o.balanceAmount.toFixed(2),
    drCr: o.drCr,
    status,
    passengers: [...o.passengers]
      .sort((a, b) => a.position - b.position)
      .map((p) => ({
        position: p.position,
        name: [p.salutation, p.name].filter(Boolean).join(" "),
        pnr: p.pnr,
        ticketNo: p.ticketNo,
      })),
  };
}

export type FlightListItem = ReturnType<typeof toListItem>;
