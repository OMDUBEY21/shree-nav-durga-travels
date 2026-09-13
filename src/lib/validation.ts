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

export const passengerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Passenger name is required")
    .max(15, "Name in block letters, max 15 characters")
    .transform((val) => val.toUpperCase()),
  age: z.coerce
    .number({ message: "Age is required" })
    .int("Age must be a whole number")
    .min(0, "Age must be 0 or more")
    .max(120, "Age must be 120 or less"),
  gender: z.enum(["M", "F"], { message: "Select gender" }),
});

export const bookingFormSchema = z
  .object({
    orderNo: z.string().min(1),
    bookingDate: z.string().min(1, "Booking date is required"),
    advance: z.coerce.number().min(0).optional().or(z.literal("").transform(() => undefined)),

    outTrainNoName: z.string().trim().min(1, "Train no. & name is required"),
    outDateOfJourney: z.string().min(1, "Date of journey is required"),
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

    passengers: z
      .array(passengerSchema)
      .min(1, "At least one passenger is required")
      .max(6, "Maximum 6 passengers"),

    hasReturn: z.boolean().default(false),
    retTrainNoName: z.string().trim().max(100).optional(),
    retDateOfJourney: z.string().optional(),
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

    consentAgreed: z.boolean().refine((v) => v === true, {
      message: "You must agree to the authorization terms",
    }),
    consentName: z.string().trim().min(1, "Signature (typed full name) is required").max(100),
  })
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

/** Raw shape as produced by form inputs, before zod coercion/transforms run. */
export type BookingFormInput = z.input<typeof bookingFormSchema>;
/** Shape after validation: coerced numbers, uppercased names, resolved classes. */
export type BookingFormValues = z.infer<typeof bookingFormSchema>;

export const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});
