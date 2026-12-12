import { z } from "zod";

export const TRAIN_CLASSES = [
  "1A",
  "2A",
  "3A",
  "SL",
  "CC",
  "2S",
  "3E",
  "EC",
  "Other",
] as const;

export const BOOKING_TYPES = ["General", "TQ/PT", "LD", "SS", "Advance", "Special"] as const;

export const PAYMENT_MODES = ["UPI", "Check", "Online transfer", "Cash"] as const;

export const PASSENGER_CHOICES = ["LB", "MB", "UB", "SL", "SU", "WS", "AS", "Others"] as const;

export const passengerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Passenger name is required")
      .max(30, "Name in block letters, max 30 characters")
      .transform((val) => val.toUpperCase()),
    age: z.coerce
      .number({ message: "Age is required" })
      .int("Age must be a whole number")
      .min(0, "Age must be 0 or more")
      .max(120, "Age must be 120 or less"),
    gender: z.enum(["M", "F", "T"], { message: "Select gender" }),
    isChild: z.boolean().default(false),
    birthOpt: z.enum(["YES", "NO"]).optional(),
    // An untouched "Select choice" dropdown submits "", which means no preference.
    choice: z.enum(PASSENGER_CHOICES).optional().or(z.literal("").transform(() => undefined)),
    otherDetails: z.string().trim().max(200).optional(),
  })
  .refine((p) => !p.isChild || (p.age >= 5 && p.age <= 11), {
    message: "Child age must be between 5 and 11 years.",
    path: ["age"],
  })
  .refine((p) => !p.isChild || !!p.birthOpt, {
    message: "Birth Opt is required for child passengers.",
    path: ["birthOpt"],
  });

/** Fields shared by the public booking form and the admin edit form. */
const bookingFieldsSchema = z.object({
  orderNo: z.string().trim().min(1, "Order No. is required").max(50),
  bookingDate: z.string().min(1, "Booking date is required"),
  advance: z.coerce.number().min(0).optional().or(z.literal("").transform(() => undefined)),
  dueAmount: z.coerce.number().min(0).optional().or(z.literal("").transform(() => undefined)),
  paymentMode: z.enum(PAYMENT_MODES).optional(),
  partyName: z.string().trim().max(100).optional(),

  farePerAdultPax: z.coerce.number().min(0).optional().or(z.literal("").transform(() => undefined)),
  farePerChildPax: z.coerce.number().min(0).optional().or(z.literal("").transform(() => undefined)),
  serviceChargePerPax: z.coerce
    .number()
    .min(0)
    .optional()
    .or(z.literal("").transform(() => undefined)),

  outTrainNoName: z.string().trim().min(1, "Train no. & name is required"),
  outDateOfJourney: z.string().min(1, "Date of journey is required"),
  outIssueDate: z.string().trim().optional(),
  outClass: z.enum(TRAIN_CLASSES, { message: "Select a class" }),
  outClassOther: z.string().trim().max(30).optional(),
  outBerths: z.coerce
    .number()
    .int()
    .min(0)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  outStationFrom: z.string().trim().min(1, "Station From is required"),
  outStationTo: z.string().trim().min(1, "Station To is required"),
  outBoardingAt: z.string().trim().max(100).optional(),
  outReservationUpto: z.string().trim().max(100).optional(),
  bookingType: z.enum(BOOKING_TYPES, { message: "Type of booking is required." }),
  journeyRequirements: z.string().trim().max(200).optional(),

  passengers: z
    .array(passengerSchema)
    .min(1, "At least one passenger is required")
    .max(6, "Maximum 6 passengers"),
  passengerRequirements: z.string().trim().max(200).optional(),

  hasReturn: z.boolean().default(false),
  retTrainNoName: z.string().trim().max(100).optional(),
  retDateOfJourney: z.string().optional(),
  retIssueDate: z.string().trim().optional(),
  retClass: z.enum(TRAIN_CLASSES).optional(),
  retClassOther: z.string().trim().max(30).optional(),
  retStationFrom: z.string().trim().max(100).optional(),
  retStationTo: z.string().trim().max(100).optional(),
  retBoardingAt: z.string().trim().max(100).optional(),

  applicantName: z.string().trim().min(1, "Full address name is required").max(100),
  applicantAddress: z.string().trim().min(1, "Address is required").max(500),
  applicantMobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),

  consentName: z.string().trim().min(1, "Signature (typed full name) is required").max(100),
});

type JourneyRefinementFields = {
  outClass: string;
  outClassOther?: string;
  hasReturn: boolean;
  retTrainNoName?: string;
  retDateOfJourney?: string;
  retClass?: string;
  retClassOther?: string;
  retStationFrom?: string;
  retStationTo?: string;
};

function withJourneyRefinements<T extends z.ZodType<JourneyRefinementFields>>(
  schema: T
) {
  return schema
    .refine((data) => data.outClass !== "Other" || !!data.outClassOther?.length, {
      message: "Please specify the class",
      path: ["outClassOther"],
    })
    .refine(
      (data) => {
        if (!data.hasReturn) return true;
        return (
          !!data.retTrainNoName &&
          !!data.retDateOfJourney &&
          !!data.retClass &&
          !!data.retStationFrom &&
          !!data.retStationTo
        );
      },
      {
        message: "Return journey details are required when return is enabled",
        path: ["retTrainNoName"],
      }
    )
    .refine(
      (data) => !data.hasReturn || data.retClass !== "Other" || !!data.retClassOther?.length,
      {
        message: "Please specify the return class",
        path: ["retClassOther"],
      }
    );
}

/**
 * Advance is mandatory unless a Party Name is selected — only on the public
 * booking form. The admin edit form does not surface Party Name at all, so
 * this rule must not apply there (see bookingEditSchema below).
 */
export const bookingFormSchema = withJourneyRefinements(bookingFieldsSchema)
  .refine((data) => !!data.partyName || data.advance !== undefined, {
    message: "Advance is required.",
    path: ["advance"],
  })
  .refine((data) => !!data.paymentMode, {
    message: "Payment mode is required.",
    path: ["paymentMode"],
  });

/** Same fields as the public form. Used by the admin edit form. */
export const bookingEditSchema = withJourneyRefinements(bookingFieldsSchema);

/** Raw shape as produced by form inputs, before zod coercion/transforms run. */
export type BookingFormInput = z.input<typeof bookingFormSchema>;
/** Shape after validation: coerced numbers, uppercased names, resolved classes. */
export type BookingFormValues = z.infer<typeof bookingFormSchema>;

export type BookingEditInput = z.input<typeof bookingEditSchema>;
export type BookingEditValues = z.infer<typeof bookingEditSchema>;

export const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

export const BOOKING_STATUSES = [
  "PENDING_APPROVAL",
  "IN_PROGRESS",
  "CONFIRMED",
  "CANCELLED",
  "WAITING_LIST",
] as const;

export type BookingStatusValue = (typeof BOOKING_STATUSES)[number];

export const BOOKING_STATUS_LABELS: Record<BookingStatusValue, string> = {
  PENDING_APPROVAL: "Pending User Approval",
  IN_PROGRESS: "In Progress",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  WAITING_LIST: "Waiting List",
};

/** Fields editable from My Bookings while status is Pending User Approval / In Progress. */
export const myBookingsJourneySchema = withJourneyRefinements(
  bookingFieldsSchema
    .pick({
      bookingDate: true,
      paymentMode: true,
      partyName: true,
      dueAmount: true,
      farePerAdultPax: true,
      farePerChildPax: true,
      serviceChargePerPax: true,
      outTrainNoName: true,
      outDateOfJourney: true,
      outIssueDate: true,
      outClass: true,
      outClassOther: true,
      outBerths: true,
      outStationFrom: true,
      outStationTo: true,
      outBoardingAt: true,
      outReservationUpto: true,
      bookingType: true,
      journeyRequirements: true,
      passengers: true,
      hasReturn: true,
      retTrainNoName: true,
      retDateOfJourney: true,
      retIssueDate: true,
      retClass: true,
      retClassOther: true,
      retStationFrom: true,
      retStationTo: true,
      retBoardingAt: true,
      applicantName: true,
      applicantAddress: true,
      applicantMobile: true,
      consentName: true,
    })
    .extend({
      advance: z.coerce
        .number({ message: "Advance is required to save changes." })
        .min(0.01, "Advance is required to save changes."),
    })
);

export type MyBookingsJourneyInput = z.input<typeof myBookingsJourneySchema>;
export type MyBookingsJourneyValues = z.infer<typeof myBookingsJourneySchema>;

export const additionalDetailsSchema = z.object({
  issueDate: z.string().min(1, "Issue Date is required."),
  pnrNumber: z.string().trim().min(1, "PNR Number is required.").max(50),
  ticketAmount: z.coerce
    .number({ message: "Ticket Amount is required." })
    .min(0.01, "Ticket Amount is required."),
});

export type AdditionalDetailsInput = z.input<typeof additionalDetailsSchema>;
export type AdditionalDetailsValues = z.infer<typeof additionalDetailsSchema>;

export const FINAL_STATUSES = ["CONFIRMED", "CANCELLED", "WAITING_LIST"] as const;
export type FinalStatusValue = (typeof FINAL_STATUSES)[number];

export const setBookingStatusSchema = z.object({
  status: z.enum(FINAL_STATUSES),
  cancellationRemarks: z.string().trim().max(200).optional(),
});

export type SetBookingStatusValues = z.infer<typeof setBookingStatusSchema>;
