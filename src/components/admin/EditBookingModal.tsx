"use client";

import { useState } from "react";
import { useForm, useFieldArray, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  bookingEditSchema,
  TRAIN_CLASSES,
  type BookingEditInput,
  type BookingEditValues,
} from "@/lib/validation";
import { updateBooking } from "@/app/actions/adminBookings";
import type { BookingListItem } from "@/lib/bookingMapper";
import { FormField, inputClass, errorInputClass } from "@/components/FormField";
import { PlusIcon, TrashIcon } from "@/components/icons";

function toDateInputValue(iso: string): string {
  return iso.slice(0, 10);
}

function classToFields(storedClass: string): { cls: string; other: string } {
  return (TRAIN_CLASSES as readonly string[]).includes(storedClass)
    ? { cls: storedClass, other: "" }
    : { cls: "Other", other: storedClass };
}

function toDefaultValues(b: BookingListItem): BookingEditInput {
  const out = classToFields(b.outClass);
  const ret = b.retClass ? classToFields(b.retClass) : { cls: "", other: "" };

  return {
    orderNo: b.orderNo,
    bookingDate: toDateInputValue(b.bookingDate),
    advance: b.advance ?? "",

    outTrainNoName: b.outTrainNoName,
    outDateOfJourney: toDateInputValue(b.outDateOfJourney),
    outClass: out.cls as BookingEditInput["outClass"],
    outClassOther: out.other,
    outBerths: b.outBerths ?? "",
    outStationFrom: b.outStationFrom,
    outStationTo: b.outStationTo,
    outBoardingAt: b.outBoardingAt ?? "",
    outReservationUpto: b.outReservationUpto ?? "",
    bookingType: b.bookingType as BookingEditInput["bookingType"],
    journeyRequirements: b.journeyRequirements ?? "",

    passengers: b.passengers.map((p) => ({
      name: p.name,
      age: p.age,
      gender: p.gender as "M" | "F" | "T",
    })),

    hasReturn: b.hasReturn,
    retTrainNoName: b.retTrainNoName ?? "",
    retDateOfJourney: b.retDateOfJourney ? toDateInputValue(b.retDateOfJourney) : "",
    retClass: (ret.cls || undefined) as BookingEditInput["retClass"],
    retClassOther: ret.other,
    retStationFrom: b.retStationFrom ?? "",
    retStationTo: b.retStationTo ?? "",
    retBoardingAt: b.retBoardingAt ?? "",

    applicantName: b.applicantName,
    applicantAddress: b.applicantAddress,
    applicantMobile: b.applicantMobile,

    consentName: b.consentName,
    passengerRequirements: b.passengerRequirements ?? "",
  };
}

export function EditBookingModal({
  booking,
  onClose,
  onSaved,
}: {
  booking: BookingListItem;
  onClose: () => void;
  onSaved: (updated: BookingListItem) => void;
}) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<BookingEditInput, unknown, BookingEditValues>({
    resolver: zodResolver(bookingEditSchema),
    defaultValues: toDefaultValues(booking),
  });

  const { fields, append, remove } = useFieldArray({ control, name: "passengers" });
  const hasReturn = watch("hasReturn");
  const outClass = watch("outClass");
  const retClass = watch("retClass");

  const onSubmit: SubmitHandler<BookingEditValues> = async (values) => {
    setSubmitError(null);
    setIsSaving(true);
    try {
      const result = await updateBooking(booking.id, values);
      if (result.success) {
        onSaved(result.booking);
      } else {
        setSubmitError(result.error);
        if (result.fieldErrors) {
          for (const [path, message] of Object.entries(result.fieldErrors)) {
            setError(path as keyof BookingEditInput, { message });
          }
        }
      }
    } catch {
      setSubmitError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-booking-title"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 px-4 py-8"
    >
      <div className="w-full max-w-4xl rounded-xl bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="edit-booking-title" className="text-lg font-semibold text-slate-900">
            Edit Booking — {booking.orderNo}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-h-[75vh] overflow-y-auto px-6 py-5">
          {submitError && (
            <div role="alert" className="mb-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
              {submitError}
            </div>
          )}

          <FieldsetTitle>Journey Details</FieldsetTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Order No." htmlFor="e-orderNo" required error={errors.orderNo?.message}>
              <input id="e-orderNo" className={`${inputClass} font-mono ${errors.orderNo ? errorInputClass : ""}`} {...register("orderNo")} />
            </FormField>
            <FormField label="Train No. & Name" htmlFor="e-outTrainNoName" required error={errors.outTrainNoName?.message}>
              <input id="e-outTrainNoName" className={`${inputClass} ${errors.outTrainNoName ? errorInputClass : ""}`} {...register("outTrainNoName")} />
            </FormField>
            <FormField label="Station From" htmlFor="e-outStationFrom" required error={errors.outStationFrom?.message}>
              <input id="e-outStationFrom" className={`${inputClass} ${errors.outStationFrom ? errorInputClass : ""}`} {...register("outStationFrom")} />
            </FormField>
            <FormField label="To" htmlFor="e-outStationTo" required error={errors.outStationTo?.message}>
              <input id="e-outStationTo" className={`${inputClass} ${errors.outStationTo ? errorInputClass : ""}`} {...register("outStationTo")} />
            </FormField>

            <FormField label="B. Date" htmlFor="e-bookingDate" required error={errors.bookingDate?.message}>
              <input id="e-bookingDate" type="date" className={`${inputClass} ${errors.bookingDate ? errorInputClass : ""}`} {...register("bookingDate")} />
            </FormField>
            <FormField label="Date of Journey" htmlFor="e-outDateOfJourney" required error={errors.outDateOfJourney?.message}>
              <input id="e-outDateOfJourney" type="date" className={`${inputClass} ${errors.outDateOfJourney ? errorInputClass : ""}`} {...register("outDateOfJourney")} />
            </FormField>
            <FormField label="No. of Berth(s) / Seats" htmlFor="e-outBerths" error={errors.outBerths?.message}>
              <input id="e-outBerths" type="number" min={0} className={`${inputClass} ${errors.outBerths ? errorInputClass : ""}`} {...register("outBerths")} />
            </FormField>
            <FormField label="Class" htmlFor="e-outClass" required error={errors.outClass?.message}>
              <select id="e-outClass" className={`${inputClass} ${errors.outClass ? errorInputClass : ""}`} {...register("outClass")}>
                {TRAIN_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </FormField>

            <FormField label="Boarding At" htmlFor="e-outBoardingAt" error={errors.outBoardingAt?.message}>
              <input id="e-outBoardingAt" className={`${inputClass} ${errors.outBoardingAt ? errorInputClass : ""}`} {...register("outBoardingAt")} />
            </FormField>
            <FormField label="Reservation Upto" htmlFor="e-outReservationUpto" error={errors.outReservationUpto?.message}>
              <input id="e-outReservationUpto" className={`${inputClass} ${errors.outReservationUpto ? errorInputClass : ""}`} {...register("outReservationUpto")} />
            </FormField>
            <FormField label="Advance" htmlFor="e-advance" error={errors.advance?.message}>
              <input id="e-advance" type="number" min={0} step="0.01" className={`${inputClass} ${errors.advance ? errorInputClass : ""}`} {...register("advance")} />
            </FormField>
            {outClass === "Other" && (
              <FormField label="Specify Class" htmlFor="e-outClassOther" required error={errors.outClassOther?.message}>
                <input id="e-outClassOther" className={`${inputClass} ${errors.outClassOther ? errorInputClass : ""}`} {...register("outClassOther")} />
              </FormField>
            )}
          </div>

          <FieldsetTitle className="mt-6">Passenger Details</FieldsetTitle>
          <div className="space-y-3">
            {fields.map((field, index) => {
              const pErr = errors.passengers?.[index];
              return (
                <div key={field.id} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_8rem_6rem_3rem] sm:items-start">
                  <FormField label={`Passenger ${index + 1} Name`} htmlFor={`e-passengers.${index}.name`} required error={pErr?.name?.message}>
                    <input id={`e-passengers.${index}.name`} maxLength={30} className={`${inputClass} uppercase ${pErr?.name ? errorInputClass : ""}`} {...register(`passengers.${index}.name` as const)} />
                  </FormField>
                  <FormField label="Gender" htmlFor={`e-passengers.${index}.gender`} required error={pErr?.gender?.message}>
                    <select id={`e-passengers.${index}.gender`} className={`${inputClass} ${pErr?.gender ? errorInputClass : ""}`} {...register(`passengers.${index}.gender` as const)}>
                      <option value="M">M</option>
                      <option value="F">F</option>
                      <option value="T">T</option>
                    </select>
                  </FormField>
                  <FormField label="Age" htmlFor={`e-passengers.${index}.age`} required error={pErr?.age?.message}>
                    <input id={`e-passengers.${index}.age`} type="number" min={0} max={120} className={`${inputClass} ${pErr?.age ? errorInputClass : ""}`} {...register(`passengers.${index}.age` as const)} />
                  </FormField>
                  <button
                    type="button"
                    disabled={fields.length <= 1}
                    onClick={() => remove(index)}
                    className="mt-6 inline-flex items-center justify-center rounded-md p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-300"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            disabled={fields.length >= 6}
            onClick={() => append({ name: "", age: "" as unknown as number, gender: "" as unknown as "M" | "F" | "T" })}
            className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-blue-700 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
          >
            <PlusIcon className="h-4 w-4" />
            Add Passenger
          </button>

          <FieldsetTitle className="mt-6">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-900">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-400" {...register("hasReturn")} />
              Onward / Return Journey Details
            </label>
          </FieldsetTitle>
          {hasReturn && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField label="Train No. & Name" htmlFor="e-retTrainNoName" required error={errors.retTrainNoName?.message}>
                <input id="e-retTrainNoName" className={`${inputClass} ${errors.retTrainNoName ? errorInputClass : ""}`} {...register("retTrainNoName")} />
              </FormField>
              <FormField label="Date of Journey" htmlFor="e-retDateOfJourney" required error={errors.retDateOfJourney?.message}>
                <input id="e-retDateOfJourney" type="date" className={`${inputClass} ${errors.retDateOfJourney ? errorInputClass : ""}`} {...register("retDateOfJourney")} />
              </FormField>
              <FormField label="Station From" htmlFor="e-retStationFrom" required error={errors.retStationFrom?.message}>
                <input id="e-retStationFrom" className={`${inputClass} ${errors.retStationFrom ? errorInputClass : ""}`} {...register("retStationFrom")} />
              </FormField>
              <FormField label="To" htmlFor="e-retStationTo" required error={errors.retStationTo?.message}>
                <input id="e-retStationTo" className={`${inputClass} ${errors.retStationTo ? errorInputClass : ""}`} {...register("retStationTo")} />
              </FormField>
              <FormField label="Class" htmlFor="e-retClass" required error={errors.retClass?.message}>
                <select id="e-retClass" defaultValue="" className={`${inputClass} ${errors.retClass ? errorInputClass : ""}`} {...register("retClass")}>
                  <option value="" disabled>Select Class</option>
                  {TRAIN_CLASSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Brd. At" htmlFor="e-retBoardingAt" error={errors.retBoardingAt?.message}>
                <input id="e-retBoardingAt" className={`${inputClass} ${errors.retBoardingAt ? errorInputClass : ""}`} {...register("retBoardingAt")} />
              </FormField>
              {retClass === "Other" && (
                <FormField label="Specify Class" htmlFor="e-retClassOther" required error={errors.retClassOther?.message}>
                  <input id="e-retClassOther" className={`${inputClass} ${errors.retClassOther ? errorInputClass : ""}`} {...register("retClassOther")} />
                </FormField>
              )}
            </div>
          )}

          <FieldsetTitle className="mt-6">Applicant &amp; Signature</FieldsetTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="e-applicantName" required error={errors.applicantName?.message}>
              <input id="e-applicantName" className={`${inputClass} ${errors.applicantName ? errorInputClass : ""}`} {...register("applicantName")} />
            </FormField>
            <FormField label="Mobile No." htmlFor="e-applicantMobile" required error={errors.applicantMobile?.message}>
              <input id="e-applicantMobile" className={`${inputClass} ${errors.applicantMobile ? errorInputClass : ""}`} {...register("applicantMobile")} />
            </FormField>
            <FormField label="Full Address" htmlFor="e-applicantAddress" required error={errors.applicantAddress?.message} className="sm:col-span-2">
              <textarea id="e-applicantAddress" rows={2} className={`${inputClass} ${errors.applicantAddress ? errorInputClass : ""}`} {...register("applicantAddress")} />
            </FormField>
            <FormField label="Signature (Signed Name)" htmlFor="e-consentName" required error={errors.consentName?.message}>
              <input id="e-consentName" className={`${inputClass} ${errors.consentName ? errorInputClass : ""}`} {...register("consentName")} />
            </FormField>
          </div>
        </form>

        <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit(onSubmit)}
            disabled={isSaving}
            className="rounded-md bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {isSaving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

function FieldsetTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h3 className={`mb-3 border-b border-slate-100 pb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 ${className ?? ""}`}>
      {children}
    </h3>
  );
}
