"use client";

import { useState } from "react";
import { useForm, useFieldArray, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  bookingFormSchema,
  TRAIN_CLASSES,
  type BookingFormInput,
  type BookingFormValues,
} from "@/lib/validation";
import { submitBooking, getNewOrderNo } from "@/app/actions/booking";
import { FormField, inputClass, errorInputClass } from "@/components/FormField";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyPassenger(): BookingFormInput["passengers"][number] {
  return { name: "", age: "" as unknown as number, gender: "" as unknown as "M" | "F" };
}

function defaultValues(orderNo: string): BookingFormInput {
  return {
    orderNo,
    bookingDate: todayISO(),
    advance: "",

    outTrainNoName: "",
    outDateOfJourney: "",
    outClass: "3A",
    outClassOther: "",
    outBerths: "",
    outStationFrom: "",
    outStationTo: "",
    outBoardingAt: "",
    outReservationUpto: "",

    passengers: [emptyPassenger()],

    hasReturn: false,
    retTrainNoName: "",
    retDateOfJourney: "",
    retClass: undefined,
    retClassOther: "",
    retStationFrom: "",
    retStationTo: "",
    retBoardingAt: "",

    applicantName: "",
    applicantAddress: "",
    applicantMobile: "",

    consentAgreed: false,
    consentName: "",
  };
}

export function BookingForm({ initialOrderNo }: { initialOrderNo: string }) {
  const [confirmation, setConfirmation] = useState<{
    orderNo: string;
    summary: BookingFormValues;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors },
  } = useForm<BookingFormInput, unknown, BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: defaultValues(initialOrderNo),
  });

  const { fields, append, remove } = useFieldArray({ control, name: "passengers" });
  const hasReturn = watch("hasReturn");
  const outClass = watch("outClass");
  const retClass = watch("retClass");
  const orderNo = watch("orderNo");

  const onSubmit: SubmitHandler<BookingFormValues> = async (values) => {
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const result = await submitBooking(values);
      if (result.success) {
        setConfirmation({ orderNo: result.orderNo, summary: values });
        const nextOrderNo = await getNewOrderNo();
        reset(defaultValues(nextOrderNo));
      } else {
        setSubmitError(result.error);
        if (result.fieldErrors) {
          for (const [path, message] of Object.entries(result.fieldErrors)) {
            setError(path as keyof BookingFormInput, { message });
          }
        }
      }
    } catch {
      setSubmitError(
        "We couldn't reach the server. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <ConfirmationCard
        orderNo={confirmation.orderNo}
        summary={confirmation.summary}
        onNewBooking={() => setConfirmation(null)}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
      {submitError && (
        <div
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {submitError}
        </div>
      )}

      {/* Booking details */}
      <Section title="Booking Details">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField label="Order No." htmlFor="orderNo">
            <input
              id="orderNo"
              readOnly
              value={orderNo}
              className={`${inputClass} bg-slate-100 font-mono font-semibold text-orange-700`}
            />
          </FormField>
          <FormField label="Booking Date" htmlFor="bookingDate" required error={errors.bookingDate?.message}>
            <input
              id="bookingDate"
              type="date"
              className={`${inputClass} ${errors.bookingDate ? errorInputClass : ""}`}
              {...register("bookingDate")}
            />
          </FormField>
          <FormField label="Advance (₹)" htmlFor="advance" error={errors.advance?.message}>
            <input
              id="advance"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              className={`${inputClass} ${errors.advance ? errorInputClass : ""}`}
              {...register("advance")}
            />
          </FormField>
        </div>
      </Section>

      {/* Outward journey */}
      <Section title="Outward Journey">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            label="Train No. & Name"
            htmlFor="outTrainNoName"
            required
            error={errors.outTrainNoName?.message}
          >
            <input
              id="outTrainNoName"
              placeholder="e.g. 12951 Mumbai Rajdhani"
              className={`${inputClass} ${errors.outTrainNoName ? errorInputClass : ""}`}
              {...register("outTrainNoName")}
            />
          </FormField>
          <FormField
            label="Date of Journey"
            htmlFor="outDateOfJourney"
            required
            error={errors.outDateOfJourney?.message}
          >
            <input
              id="outDateOfJourney"
              type="date"
              className={`${inputClass} ${errors.outDateOfJourney ? errorInputClass : ""}`}
              {...register("outDateOfJourney")}
            />
          </FormField>
          <FormField label="Station From" htmlFor="outStationFrom" required error={errors.outStationFrom?.message}>
            <input
              id="outStationFrom"
              className={`${inputClass} ${errors.outStationFrom ? errorInputClass : ""}`}
              {...register("outStationFrom")}
            />
          </FormField>
          <FormField label="Station To" htmlFor="outStationTo" required error={errors.outStationTo?.message}>
            <input
              id="outStationTo"
              className={`${inputClass} ${errors.outStationTo ? errorInputClass : ""}`}
              {...register("outStationTo")}
            />
          </FormField>
          <FormField label="Class" htmlFor="outClass" required error={errors.outClass?.message}>
            <select
              id="outClass"
              className={`${inputClass} ${errors.outClass ? errorInputClass : ""}`}
              {...register("outClass")}
            >
              {TRAIN_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </FormField>
          {outClass === "Other" && (
            <FormField
              label="Specify Class"
              htmlFor="outClassOther"
              required
              error={errors.outClassOther?.message}
            >
              <input
                id="outClassOther"
                className={`${inputClass} ${errors.outClassOther ? errorInputClass : ""}`}
                {...register("outClassOther")}
              />
            </FormField>
          )}
          <FormField label="No. of Berths/Seats" htmlFor="outBerths" error={errors.outBerths?.message}>
            <input
              id="outBerths"
              type="number"
              min={0}
              className={`${inputClass} ${errors.outBerths ? errorInputClass : ""}`}
              {...register("outBerths")}
            />
          </FormField>
          <FormField label="Boarding At" htmlFor="outBoardingAt" error={errors.outBoardingAt?.message}>
            <input
              id="outBoardingAt"
              className={`${inputClass} ${errors.outBoardingAt ? errorInputClass : ""}`}
              {...register("outBoardingAt")}
            />
          </FormField>
          <FormField
            label="Reservation Upto"
            htmlFor="outReservationUpto"
            error={errors.outReservationUpto?.message}
          >
            <input
              id="outReservationUpto"
              className={`${inputClass} ${errors.outReservationUpto ? errorInputClass : ""}`}
              {...register("outReservationUpto")}
            />
          </FormField>
        </div>
      </Section>

      {/* Passengers */}
      <Section title="Passengers">
        {errors.passengers?.root?.message && (
          <p className="mb-2 text-sm text-red-600" role="alert">
            {errors.passengers.root.message}
          </p>
        )}
        <div className="space-y-4">
          {fields.map((field, index) => {
            const passengerErrors = errors.passengers?.[index];
            return (
              <div
                key={field.id}
                className="rounded-lg border border-slate-200 p-4 bg-slate-50/60"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-slate-600">
                    Passenger {index + 1}
                  </span>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="text-sm text-red-600 hover:text-red-800 focus:outline-none focus:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField
                    label="Name (block letters, max 15)"
                    htmlFor={`passengers.${index}.name`}
                    required
                    error={passengerErrors?.name?.message}
                  >
                    <input
                      id={`passengers.${index}.name`}
                      maxLength={15}
                      className={`${inputClass} uppercase ${
                        passengerErrors?.name ? errorInputClass : ""
                      }`}
                      {...register(`passengers.${index}.name` as const)}
                    />
                  </FormField>
                  <FormField
                    label="Age"
                    htmlFor={`passengers.${index}.age`}
                    required
                    error={passengerErrors?.age?.message}
                  >
                    <input
                      id={`passengers.${index}.age`}
                      type="number"
                      min={0}
                      max={120}
                      className={`${inputClass} ${
                        passengerErrors?.age ? errorInputClass : ""
                      }`}
                      {...register(`passengers.${index}.age` as const)}
                    />
                  </FormField>
                  <FormField
                    label="Gender"
                    htmlFor={`passengers.${index}.gender`}
                    required
                    error={passengerErrors?.gender?.message}
                  >
                    <select
                      id={`passengers.${index}.gender`}
                      className={`${inputClass} ${
                        passengerErrors?.gender ? errorInputClass : ""
                      }`}
                      defaultValue=""
                      {...register(`passengers.${index}.gender` as const)}
                    >
                      <option value="" disabled>
                        Select
                      </option>
                      <option value="M">M</option>
                      <option value="F">F</option>
                    </select>
                  </FormField>
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          disabled={fields.length >= 6}
          onClick={() => append(emptyPassenger())}
          className="mt-4 inline-flex items-center rounded-md border border-orange-600 px-4 py-2 text-sm font-medium text-orange-700 hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-orange-200 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400 disabled:hover:bg-transparent"
        >
          + Add passenger
        </button>
      </Section>

      {/* Return journey */}
      <Section title="Return Journey">
        <label className="flex items-center gap-2 mb-4 cursor-pointer">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-400"
            {...register("hasReturn")}
          />
          <span className="text-sm font-medium text-slate-700">
            This booking includes a return journey
          </span>
        </label>

        {hasReturn && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Train No. & Name"
              htmlFor="retTrainNoName"
              required
              error={errors.retTrainNoName?.message}
            >
              <input
                id="retTrainNoName"
                className={`${inputClass} ${errors.retTrainNoName ? errorInputClass : ""}`}
                {...register("retTrainNoName")}
              />
            </FormField>
            <FormField
              label="Date of Journey"
              htmlFor="retDateOfJourney"
              required
              error={errors.retDateOfJourney?.message}
            >
              <input
                id="retDateOfJourney"
                type="date"
                className={`${inputClass} ${errors.retDateOfJourney ? errorInputClass : ""}`}
                {...register("retDateOfJourney")}
              />
            </FormField>
            <FormField
              label="Station From"
              htmlFor="retStationFrom"
              required
              error={errors.retStationFrom?.message}
            >
              <input
                id="retStationFrom"
                className={`${inputClass} ${errors.retStationFrom ? errorInputClass : ""}`}
                {...register("retStationFrom")}
              />
            </FormField>
            <FormField
              label="Station To"
              htmlFor="retStationTo"
              required
              error={errors.retStationTo?.message}
            >
              <input
                id="retStationTo"
                className={`${inputClass} ${errors.retStationTo ? errorInputClass : ""}`}
                {...register("retStationTo")}
              />
            </FormField>
            <FormField label="Class" htmlFor="retClass" required error={errors.retClass?.message}>
              <select
                id="retClass"
                defaultValue=""
                className={`${inputClass} ${errors.retClass ? errorInputClass : ""}`}
                {...register("retClass")}
              >
                <option value="" disabled>
                  Select class
                </option>
                {TRAIN_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>
            {retClass === "Other" && (
              <FormField
                label="Specify Class"
                htmlFor="retClassOther"
                required
                error={errors.retClassOther?.message}
              >
                <input
                  id="retClassOther"
                  className={`${inputClass} ${errors.retClassOther ? errorInputClass : ""}`}
                  {...register("retClassOther")}
                />
              </FormField>
            )}
            <FormField label="Boarding At" htmlFor="retBoardingAt" error={errors.retBoardingAt?.message}>
              <input
                id="retBoardingAt"
                className={`${inputClass} ${errors.retBoardingAt ? errorInputClass : ""}`}
                {...register("retBoardingAt")}
              />
            </FormField>
          </div>
        )}
      </Section>

      {/* Applicant details */}
      <Section title="Applicant Details">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            label="Full Name"
            htmlFor="applicantName"
            required
            error={errors.applicantName?.message}
          >
            <input
              id="applicantName"
              className={`${inputClass} ${errors.applicantName ? errorInputClass : ""}`}
              {...register("applicantName")}
            />
          </FormField>
          <FormField
            label="Mobile No."
            htmlFor="applicantMobile"
            required
            error={errors.applicantMobile?.message}
          >
            <input
              id="applicantMobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              className={`${inputClass} ${errors.applicantMobile ? errorInputClass : ""}`}
              {...register("applicantMobile")}
            />
          </FormField>
          <FormField
            label="Address"
            htmlFor="applicantAddress"
            required
            error={errors.applicantAddress?.message}
            className="sm:col-span-2"
          >
            <textarea
              id="applicantAddress"
              rows={3}
              className={`${inputClass} ${errors.applicantAddress ? errorInputClass : ""}`}
              {...register("applicantAddress")}
            />
          </FormField>
        </div>
      </Section>

      {/* Authorization */}
      <Section title="Authorization">
        <ol className="list-decimal list-inside space-y-1 text-sm text-slate-700 mb-4">
          <li>
            I authorize Shree Nav Durga Travels to book or cancel tickets and sign on my
            behalf.
          </li>
          <li>I agree to pay the extra investment, service charge, or delivery charge of the ticket.</li>
          <li>
            I assure that I will pay the service charge and cancellation charge if I do not
            collect the ticket within 3 days of booking.
          </li>
        </ol>

        <label className="flex items-start gap-2 mb-4 cursor-pointer">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-400"
            {...register("consentAgreed")}
          />
          <span className="text-sm font-medium text-slate-700">
            I have read and agree to the above terms.
            <span className="text-red-600 ml-0.5">*</span>
          </span>
        </label>
        {errors.consentAgreed?.message && (
          <p className="-mt-3 mb-4 text-sm text-red-600" role="alert">
            {errors.consentAgreed.message}
          </p>
        )}

        <FormField
          label="Signature (type your full name)"
          htmlFor="consentName"
          required
          error={errors.consentName?.message}
        >
          <input
            id="consentName"
            className={`${inputClass} ${errors.consentName ? errorInputClass : ""}`}
            {...register("consentName")}
          />
        </FormField>
      </Section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center rounded-md bg-orange-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-orange-300"
        >
          {isSubmitting ? "Submitting…" : "Submit Booking"}
        </button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900 mb-4 pb-2 border-b border-slate-100">
        {title}
      </h2>
      {children}
    </section>
  );
}

function ConfirmationCard({
  orderNo,
  summary,
  onNewBooking,
}: {
  orderNo: string;
  summary: BookingFormValues;
  onNewBooking: () => void;
}) {
  return (
    <div className="rounded-xl border border-green-200 bg-green-50 p-6 sm:p-8 text-center shadow-sm">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-600 text-white text-2xl">
        ✓
      </div>
      <h2 className="text-xl font-bold text-slate-900 mb-1">Booking Received</h2>
      <p className="text-slate-600 mb-4">
        Your order number is
        <span className="ml-2 font-mono text-lg font-bold text-orange-700">{orderNo}</span>
      </p>
      <div className="mx-auto max-w-md text-left rounded-lg bg-white border border-slate-200 p-4 mb-6 text-sm text-slate-700 space-y-1">
        <p>
          <span className="font-medium">Applicant:</span> {summary.applicantName}
        </p>
        <p>
          <span className="font-medium">Train:</span> {summary.outTrainNoName}
        </p>
        <p>
          <span className="font-medium">Route:</span> {summary.outStationFrom} →{" "}
          {summary.outStationTo}
        </p>
        <p>
          <span className="font-medium">Date of Journey:</span> {summary.outDateOfJourney}
        </p>
        <p>
          <span className="font-medium">Passengers:</span> {summary.passengers.length}
        </p>
      </div>
      <button
        type="button"
        onClick={onNewBooking}
        className="inline-flex items-center justify-center rounded-md bg-orange-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2"
      >
        Make Another Booking
      </button>
    </div>
  );
}
