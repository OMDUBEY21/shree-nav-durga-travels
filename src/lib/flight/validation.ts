import { z } from "zod";
import { MONEY_PATTERN } from "@/lib/flight/money";
import { DR_CR, MAX_FLIGHT_PASSENGERS, MAX_REGISTER_MEMBERS } from "@/lib/flight/constants";

// Every transform here is safe to apply twice: the browser validates, then the server
// validates the browser's output again with the same schema.

/** Access Text fields hold 255 characters. */
const text = z.string().trim().max(255, "Maximum 255 characters");
const required = (message: string) => text.min(1, message);

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Latest date that can be "today" anywhere (the server may be in another time zone). */
function latestToday(): string {
  return new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10);
}

const requiredDate = (message: string) => z.string().min(1, message).refine(isRealDate, "Enter a valid date");
const optionalDate = z.string().refine((v) => v === "" || isRealDate(v), "Enter a valid date");

const money = z
  .string()
  .trim()
  .refine((v) => v === "" || MONEY_PATTERN.test(v), "Enter an amount of 0 or more, with up to 2 decimals");
const requiredMoney = (message: string) => money.refine((v) => v !== "", message);

const count = z.coerce
  .number({ message: "Enter a number" })
  .int("Whole numbers only")
  .min(0, "Cannot be negative")
  .max(MAX_FLIGHT_PASSENGERS, `Maximum ${MAX_FLIGHT_PASSENGERS}`);

export const flightPassengerSchema = z
  .object({
    salutation: text,
    name: required("Passenger name is required").transform((v) => v.toUpperCase()),
    dob: requiredDate("Date of birth is required").refine(
      (v) => v <= latestToday(),
      "Date of birth cannot be in the future"
    ),
    pnr: required("PNR is required").transform((v) => v.toUpperCase()),
    ticketNo: required("Ticket number is required"),
    passportNo: text.transform((v) => v.toUpperCase()),
    passportIssueDate: optionalDate.refine(
      (v) => v === "" || v <= latestToday(),
      "Issue date cannot be in the future"
    ),
    passportExpiryDate: optionalDate,
    passportCountry: text,
  })
  .superRefine((p, ctx) => {
    if ((p.passportIssueDate || p.passportExpiryDate || p.passportCountry) && !p.passportNo) {
      ctx.addIssue({ code: "custom", path: ["passportNo"], message: "Enter the passport number for these details" });
    }
    if (p.passportIssueDate && p.passportExpiryDate && p.passportExpiryDate <= p.passportIssueDate) {
      ctx.addIssue({ code: "custom", path: ["passportExpiryDate"], message: "Expiry date must be after the issue date" });
    }
  });

export const flightOrderSchema = z
  .object({
    orderDate: requiredDate("Order date is required"),
    bookingDate: requiredDate("Booking date is required"),
    airline: required("Airline is required"),
    source: text,
    fromPlace: required("From is required"),
    toPlace: required("To is required"),
    travelDate: requiredDate("Travel date is required"),
    flightNo: required("Flight number is required").transform((v) => v.toUpperCase()),
    onwardFlightNo: text.transform((v) => v.toUpperCase()),
    fareType: required("Select a fare type"),
    adults: count,
    child: count,
    infant: count,

    hasReturn: z.boolean(),
    returnDate: optionalDate,
    returnFlightNo: text.transform((v) => v.toUpperCase()),
    returnSource: text,
    returnFrom: text,
    returnTo: text,
    returnFareType: text,

    partyName: text,
    address: text,
    mobile: text.refine((v) => v === "" || /^\+?[\d\s-]{10,15}$/.test(v), "Enter a valid mobile number"),
    whatsapp: text.refine((v) => v === "" || /^\+?[\d\s-]{10,15}$/.test(v), "Enter a valid WhatsApp number"),

    passengers: z
      .array(flightPassengerSchema)
      .min(1, "Add at least one passenger")
      .max(MAX_FLIGHT_PASSENGERS, `Maximum ${MAX_FLIGHT_PASSENGERS} passengers per order`),

    fare1: money,
    fare2: money,
    debitAmount: requiredMoney("Debit amount is required"),
    creditAmount: requiredMoney("Credit amount is required"),
    balanceAmount: requiredMoney("Balance amount is required"),
    drCr: z.enum(DR_CR, { message: "Select Dr or Cr" }),
    advance: money,
    paymentType: text,
    paymentTo: text,
    paymentDate: optionalDate,
    paidRs: money,
    billNo: text,
    dueClearedOn: optionalDate,

    remarksJourney: text,
    remarksSource: text,
    remarksPayment: text,
  })
  .superRefine((o, ctx) => {
    const total = o.adults + o.child + o.infant;
    if (total !== o.passengers.length) {
      ctx.addIssue({
        code: "custom",
        path: ["adults"],
        message: `Adults + Child + Infant is ${total}, but there ${o.passengers.length === 1 ? "is 1 passenger row" : `are ${o.passengers.length} passenger rows`}`,
      });
    }
    if (o.hasReturn && o.returnDate && o.travelDate && o.returnDate < o.travelDate) {
      ctx.addIssue({ code: "custom", path: ["returnDate"], message: "Return date cannot be before the travel date" });
    }
    const seen = new Set<string>();
    o.passengers.forEach((p, i) => {
      const key = p.ticketNo.toUpperCase();
      if (key && seen.has(key)) {
        ctx.addIssue({ code: "custom", path: ["passengers", i, "ticketNo"], message: "This ticket number is used twice" });
      }
      seen.add(key);
    });
  });

export type FlightOrderInput = z.input<typeof flightOrderSchema>;
export type FlightOrderValues = z.output<typeof flightOrderSchema>;

export const paxRecordSchema = z.object({
  name: required("Name is required"),
  members: z
    .array(
      z.object({
        name: required("Passenger name is required").transform((v) => v.toUpperCase()),
        dob: optionalDate.refine((v) => v === "" || v <= latestToday(), "Date of birth cannot be in the future"),
        passportNo: text.transform((v) => v.toUpperCase()),
      })
    )
    .min(1, "Add at least one passenger")
    .max(MAX_REGISTER_MEMBERS, `Maximum ${MAX_REGISTER_MEMBERS} passengers`),
});

export type PaxRecordInput = z.input<typeof paxRecordSchema>;
export type PaxRecordValues = z.output<typeof paxRecordSchema>;
