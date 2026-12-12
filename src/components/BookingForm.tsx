"use client";

import { useEffect, useState } from "react";
import { useForm, useFieldArray, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  bookingFormSchema,
  TRAIN_CLASSES,
  BOOKING_TYPES,
  PAYMENT_MODES,
  PASSENGER_CHOICES,
  type BookingFormInput,
  type BookingFormValues,
} from "@/lib/validation";
import { computeFareTotals, formatAmt } from "@/lib/fareCalculations";
import { isAgeInChildRange, passengerTableGridCols } from "@/lib/passengerTable";
import { submitBooking, getOrderNoPreview } from "@/app/actions/booking";
import type { PartyMasterItem } from "@/app/actions/partyMaster";
import { AddPartyNameModal } from "@/components/AddPartyNameModal";
import { DueAdvanceModal } from "@/components/DueAdvanceModal";
import { FareDetails } from "@/components/FareDetails";
import { PrintOrderForm } from "@/components/PrintOrderForm";
import { PrintReservationForm } from "@/components/PrintReservationForm";
import { ReservationTabs } from "@/components/nav/ReservationTabs";
import { usePrintOutput } from "@/components/print/usePrintOutput";
import { FormField, Section, inputClass, inputWithIconClass, errorInputClass } from "@/components/FormField";
import {
  HashIcon,
  CalendarIcon,
  RupeeIcon,
  TrainIcon,
  SeatIcon,
  MapPinIcon,
  ClockIcon,
  FlagIcon,
  UsersIcon,
  PhoneIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  SendIcon,
  RotateCcwIcon,
  InfoIcon,
  TagIcon,
  EyeIcon,
  CardIcon,
  PrinterIcon,
  EditSquareIcon,
} from "@/components/icons";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "";
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function emptyPassenger(): BookingFormInput["passengers"][number] {
  return {
    name: "",
    age: "" as unknown as number,
    gender: "" as unknown as "M" | "F" | "T",
    isChild: false,
    birthOpt: undefined,
    choice: undefined,
    otherDetails: "",
  };
}

function defaultValues(): BookingFormInput {
  return {
    orderNo: "",
    bookingDate: todayISO(),
    advance: "",
    dueAmount: "",
    paymentMode: "" as unknown as BookingFormInput["paymentMode"],
    partyName: "",
    farePerAdultPax: "",
    farePerChildPax: "",
    serviceChargePerPax: "",

    outTrainNoName: "",
    outDateOfJourney: "",
    outIssueDate: "",
    outClass: "" as unknown as BookingFormInput["outClass"],
    outClassOther: "",
    outBerths: "",
    outStationFrom: "",
    outStationTo: "",
    outBoardingAt: "",
    outReservationUpto: "",
    bookingType: "" as unknown as BookingFormInput["bookingType"],
    journeyRequirements: "",

    passengers: [emptyPassenger()],
    passengerRequirements: "",

    hasReturn: false,
    retTrainNoName: "",
    retDateOfJourney: "",
    retIssueDate: "",
    retClass: undefined,
    retClassOther: "",
    retStationFrom: "",
    retStationTo: "",
    retBoardingAt: "",

    applicantName: "",
    applicantAddress: "",
    applicantMobile: "",

    consentName: "",
  };
}

export function BookingForm({ initialParties }: { initialParties: PartyMasterItem[] }) {
  const [confirmation, setConfirmation] = useState<{
    orderNo: string;
    summary: BookingFormValues;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showValidationBanner, setShowValidationBanner] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parties, setParties] = useState(initialParties);
  const [showAddPartyModal, setShowAddPartyModal] = useState(false);
  const [otherDetailsIndex, setOtherDetailsIndex] = useState<number | null>(null);
  const [otherDetailsDraft, setOtherDetailsDraft] = useState("");
  const [showJourneyRemarksModal, setShowJourneyRemarksModal] = useState(false);
  const [journeyRemarksDraft, setJourneyRemarksDraft] = useState("");
  const [showDueModal, setShowDueModal] = useState(false);
  const { printMode, printData, triggerPrint } = usePrintOutput();

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setError,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<BookingFormInput, unknown, BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: defaultValues(),
  });

  const { fields, append, remove } = useFieldArray({ control, name: "passengers" });
  const hasReturn = watch("hasReturn");
  const outClass = watch("outClass");
  const retClass = watch("retClass");
  const bookingDate = watch("bookingDate");

  useEffect(() => {
    if (!bookingDate) return;
    let active = true;
    getOrderNoPreview(bookingDate).then((no) => {
      if (active) setValue("orderNo", no);
    });
    return () => {
      active = false;
    };
  }, [bookingDate, setValue]);
  const journeyRequirements = watch("journeyRequirements");
  const partyName = watch("partyName");
  const isAdvanceRequired = !partyName;
  const advanceValue = watch("advance");

  const passengersWatch = watch("passengers");
  const farePerAdultPax = watch("farePerAdultPax");
  const farePerChildPax = watch("farePerChildPax");
  const serviceChargePerPax = watch("serviceChargePerPax");

  const { adultCount, childCount, fairsAdult, faresChild, calculativeAmt, totalTentativeAmt } =
    computeFareTotals({
      passengers: passengersWatch,
      farePerAdultPax,
      farePerChildPax,
      serviceChargePerPax,
    });

  const handlePrintOrderForm = () => triggerPrint("order", getValues());
  const handlePrintReservationForm = () => triggerPrint("reservation", getValues());

  const onSubmit: SubmitHandler<BookingFormValues> = async (values) => {
    setSubmitError(null);
    setShowValidationBanner(false);
    setIsSubmitting(true);
    try {
      const result = await submitBooking(values);
      if (result.success) {
        setConfirmation({ orderNo: result.orderNo, summary: values });
        reset(defaultValues());
        setValue("orderNo", await getOrderNoPreview(todayISO()));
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

  const handleReset = () => {
    setSubmitError(null);
    setShowValidationBanner(false);
    reset(defaultValues());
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
    <>
    <form
      onSubmit={handleSubmit(onSubmit, () => setShowValidationBanner(true))}
      noValidate
      className="space-y-6 print:hidden"
    >
      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {submitError}
        </div>
      )}
      {showValidationBanner && Object.keys(errors).length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          Please fix the fields highlighted in red below before submitting.
        </div>
      )}

      {/* Journey details */}
      <Section
        title="Journey Details"
        icon={<EditSquareIcon className="h-6 w-6" />}
        action={<ReservationTabs active="Reservation Order Form" />}
      >
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <FormField
            label="Order No."
            htmlFor="orderNo"
            required
            error={errors.orderNo?.message}
            icon={<HashIcon className="h-4 w-4" />}
          >
            <input
              id="orderNo"
              readOnly
              tabIndex={-1}
              className={`${inputWithIconClass} bg-slate-100 font-mono font-semibold text-blue-800 ${
                errors.orderNo ? errorInputClass : ""
              }`}
              {...register("orderNo")}
            />
          </FormField>
          <FormField
            label="B. Date"
            htmlFor="bookingDate"
            required
            error={errors.bookingDate?.message}
            icon={<CalendarIcon className="h-4 w-4" />}
          >
            <input
              id="bookingDate"
              type="date"
              className={`${inputWithIconClass} ${errors.bookingDate ? errorInputClass : ""}`}
              {...register("bookingDate")}
            />
          </FormField>
          <FormField
            label="Advance"
            htmlFor="advance"
            required={isAdvanceRequired}
            error={errors.advance?.message}
          >
            <div className="flex items-stretch gap-2">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-icon-blue">
                  <RupeeIcon className="h-4 w-4" />
                </span>
                <input
                  id="advance"
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  className={`${inputWithIconClass} ${errors.advance ? errorInputClass : ""}`}
                  {...register("advance")}
                />
              </div>
              <button
                type="button"
                onClick={() => setShowDueModal(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-700 bg-white px-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <PlusIcon className="h-4 w-4" />
                Due
              </button>
            </div>
          </FormField>
          <FormField
            label="Payment Mode"
            htmlFor="paymentMode"
            required
            error={errors.paymentMode?.message}
            icon={<CardIcon className="h-4 w-4" />}
          >
            <select
              id="paymentMode"
              defaultValue=""
              className={`${inputWithIconClass} ${errors.paymentMode ? errorInputClass : ""}`}
              {...register("paymentMode")}
            >
              <option value="">Payment Mode</option>
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Party Name" htmlFor="partyName">
            <div className="flex items-stretch gap-2">
              <select
                id="partyName"
                className={`${inputClass} flex-1`}
                {...register("partyName")}
              >
                <option value="">Select party</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.partyName}>
                    {p.partyName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowAddPartyModal(true)}
                aria-label="Add party name"
                title="Add party name"
                className="inline-flex w-11 shrink-0 items-center justify-center rounded-lg border border-blue-700 bg-white text-blue-700 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <PlusIcon className="h-4 w-4" />
              </button>
            </div>
          </FormField>
        </div>

        {showAddPartyModal && (
          <AddPartyNameModal
            onClose={() => setShowAddPartyModal(false)}
            onAdded={(party) => {
              setParties((prev) =>
                prev.some((p) => p.id === party.id) ? prev : [...prev, party].sort((a, b) => a.partyName.localeCompare(b.partyName))
              );
              setValue("partyName", party.partyName, { shouldValidate: true, shouldDirty: true });
            }}
          />
        )}

        {showDueModal && (
          <DueAdvanceModal
            previouslyPaid={Number(advanceValue) || 0}
            initialDueAmount={String(getValues("dueAmount") ?? "")}
            onCancel={() => setShowDueModal(false)}
            onSave={(dueAmount) => {
              setValue("dueAmount", dueAmount, { shouldDirty: true });
              setShowDueModal(false);
            }}
          />
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Row 1 */}
          <FormField
            label="Train No. & Name"
            htmlFor="outTrainNoName"
            required
            error={errors.outTrainNoName?.message}
            icon={<TrainIcon className="h-4 w-4" />}
          >
            <input
              id="outTrainNoName"
              placeholder="e.g. 12951 - Mumbai Rajdhani"
              className={`${inputWithIconClass} ${errors.outTrainNoName ? errorInputClass : ""}`}
              {...register("outTrainNoName")}
            />
          </FormField>
          <FormField
            label="Station From"
            htmlFor="outStationFrom"
            required
            error={errors.outStationFrom?.message}
            icon={<MapPinIcon className="h-4 w-4" />}
          >
            <input
              id="outStationFrom"
              placeholder="Enter boarding station"
              className={`${inputWithIconClass} ${errors.outStationFrom ? errorInputClass : ""}`}
              {...register("outStationFrom")}
            />
          </FormField>
          <FormField
            label="To"
            htmlFor="outStationTo"
            required
            error={errors.outStationTo?.message}
            icon={<MapPinIcon className="h-4 w-4" />}
          >
            <input
              id="outStationTo"
              placeholder="Enter destination station"
              className={`${inputWithIconClass} ${errors.outStationTo ? errorInputClass : ""}`}
              {...register("outStationTo")}
            />
          </FormField>
          <FormField
            label="Date of Journey"
            htmlFor="outDateOfJourney"
            required
            error={errors.outDateOfJourney?.message}
            icon={<CalendarIcon className="h-4 w-4" />}
          >
            <input
              id="outDateOfJourney"
              type="date"
              className={`${inputWithIconClass} ${errors.outDateOfJourney ? errorInputClass : ""}`}
              {...register("outDateOfJourney")}
            />
          </FormField>

          {/* Row 2 */}
          <FormField
            label="No. of Berth(s) / Seats"
            htmlFor="outBerths"
            error={errors.outBerths?.message}
            icon={<SeatIcon className="h-4 w-4" />}
          >
            <input
              id="outBerths"
              type="number"
              min={0}
              className={`${inputWithIconClass} ${errors.outBerths ? errorInputClass : ""}`}
              {...register("outBerths")}
            />
          </FormField>
          <FormField
            label="Class"
            htmlFor="outClass"
            required
            error={errors.outClass?.message}
            icon={<SeatIcon className="h-4 w-4" />}
          >
            <select
              id="outClass"
              defaultValue=""
              className={`${inputWithIconClass} ${errors.outClass ? errorInputClass : ""}`}
              {...register("outClass")}
            >
              <option value="">Select type of class</option>
              {TRAIN_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Boarding At"
            htmlFor="outBoardingAt"
            error={errors.outBoardingAt?.message}
            icon={<ClockIcon className="h-4 w-4" />}
          >
            <input
              id="outBoardingAt"
              className={`${inputWithIconClass} ${errors.outBoardingAt ? errorInputClass : ""}`}
              {...register("outBoardingAt")}
            />
          </FormField>
          <FormField
            label="Reservation Upto"
            htmlFor="outReservationUpto"
            error={errors.outReservationUpto?.message}
            icon={<FlagIcon className="h-4 w-4" />}
          >
            <input
              id="outReservationUpto"
              className={`${inputWithIconClass} ${errors.outReservationUpto ? errorInputClass : ""}`}
              {...register("outReservationUpto")}
            />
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
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField
            label="Type of Booking"
            htmlFor="bookingType"
            required
            error={errors.bookingType?.message}
            icon={<TagIcon className="h-4 w-4" />}
          >
            <select
              id="bookingType"
              defaultValue=""
              className={`${inputWithIconClass} ${errors.bookingType ? errorInputClass : ""}`}
              {...register("bookingType")}
            >
              <option value="">Select type of booking</option>
              {BOOKING_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </FormField>

          <div className="sm:col-span-1 lg:col-span-2">
            <label htmlFor="journeyRequirements" className="mb-1.5 flex items-center gap-1 text-sm font-bold text-label-blue">
              Journey Remarks
              <span title="Optional notes about anything specific to this journey.">
                <InfoIcon className="h-3.5 w-3.5 shrink-0 text-icon-blue" />
              </span>
            </label>
            <button
              id="journeyRequirements"
              type="button"
              onClick={() => {
                setJourneyRemarksDraft(getValues("journeyRequirements") ?? "");
                setShowJourneyRemarksModal(true);
              }}
              aria-label="View or edit journey remarks"
              className={`${inputClass} flex h-[46px] items-center justify-between gap-2 text-left`}
            >
              <span className="truncate text-sm font-medium text-input-value">
                {journeyRequirements}
              </span>
              <EyeIcon className="h-4 w-4 shrink-0 text-icon-blue" />
            </button>
          </div>

          <FormField
            label="Issue Date"
            htmlFor="outIssueDate"
            error={errors.outIssueDate?.message}
            icon={<CalendarIcon className="h-4 w-4" />}
          >
            <input
              id="outIssueDate"
              type="date"
              className={`${inputWithIconClass} ${errors.outIssueDate ? errorInputClass : ""}`}
              {...register("outIssueDate")}
            />
          </FormField>
        </div>
      </Section>

      {showJourneyRemarksModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="journey-remarks-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 id="journey-remarks-title" className="text-lg font-bold text-label-blue">
                Journey Remarks
              </h3>
              <button
                type="button"
                onClick={() => setShowJourneyRemarksModal(false)}
                aria-label="Close"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="relative">
              <textarea
                autoFocus
                rows={4}
                maxLength={200}
                value={journeyRemarksDraft}
                onChange={(e) => setJourneyRemarksDraft(e.target.value)}
                className={`${inputClass} resize-none pb-6`}
              />
              <span className="pointer-events-none absolute bottom-2 right-3 text-xs text-placeholder-blue">
                {journeyRemarksDraft.length}/200
              </span>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowJourneyRemarksModal(false)}
                className="rounded-md border border-blue-700 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setValue("journeyRequirements", journeyRemarksDraft, { shouldDirty: true });
                  setShowJourneyRemarksModal(false);
                }}
                className="rounded-md bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Passengers */}
      <Section title="Passenger Details" icon={<UsersIcon className="h-5 w-5" />}>
        <p className="-mt-2 mb-4 text-sm text-placeholder-blue">
          Name in Block Letters, not more than 30 letters
        </p>

        {errors.passengers?.root?.message && (
          <p className="mb-2 text-sm text-red-600" role="alert">
            {errors.passengers.root.message}
          </p>
        )}

        <div className="overflow-x-auto">
        <div className="min-w-0 md:min-w-[946px]">
        {/* Column headings, shown only once the layout is wide enough to look like a table */}
        <div className={`hidden gap-3 border-b border-border-blue/40 pb-2 text-xs font-bold uppercase tracking-wide text-label-blue md:grid ${passengerTableGridCols}`}>
          <div>Sr. No.</div>
          <div>
            Passenger Name<span className="ml-0.5 text-red-600">*</span>
          </div>
          <div>
            Gender (M/F)<span className="ml-0.5 text-red-600">*</span>
          </div>
          <div>
            Age<span className="ml-0.5 text-red-600">*</span>
          </div>
          <div className="flex items-center justify-center gap-1 text-center">
            Child
            <span title="Select Child if the passenger is between 5 and 11 years old.">
              <InfoIcon className="h-3.5 w-3.5 shrink-0 normal-case text-icon-blue" />
            </span>
          </div>
          <div className="flex items-center gap-1">
            Birth Opt
            <span title="If Yes → Fare will be full, for No → Fare will be half">
              <InfoIcon className="h-3.5 w-3.5 shrink-0 normal-case text-icon-blue" />
            </span>
          </div>
          <div>Choice If Any</div>
          <div>Other Details</div>
          <div>Action</div>
        </div>

        <div className="divide-y divide-slate-100 md:divide-y-0">
          {fields.map((field, index) => {
            const passengerErrors = errors.passengers?.[index];
            const ageValue = watch(`passengers.${index}.age`);
            const isChildValue = isAgeInChildRange(
              ageValue === undefined || ageValue === null ? "" : String(ageValue)
            );
            const choiceValue = watch(`passengers.${index}.choice`);
            const otherDetailsValue = watch(`passengers.${index}.otherDetails`);
            return (
              <div
                key={field.id}
                className={`grid grid-cols-1 gap-3 py-4 first:pt-3 md:grid md:items-start md:gap-3 md:border-b md:border-slate-100 md:py-3 ${passengerTableGridCols}`}
              >
                <div className="hidden items-center pt-2.5 text-sm text-slate-500 md:flex">
                  {index + 1}
                </div>

                <div className="sm:col-span-1">
                  <label
                    htmlFor={`passengers.${index}.name`}
                    className="mb-1 block text-sm font-bold text-label-blue md:hidden"
                  >
                    Passenger Name<span className="ml-0.5 text-red-600">*</span>
                  </label>
                  <PassengerIconField error={!!passengerErrors?.name}>
                    <input
                      id={`passengers.${index}.name`}
                      maxLength={30}
                      className={`${passengerFieldInputClass} uppercase`}
                      {...register(`passengers.${index}.name` as const)}
                    />
                  </PassengerIconField>
                  {passengerErrors?.name && (
                    <p className="mt-1 text-xs text-red-600">{passengerErrors.name.message}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`passengers.${index}.gender`}
                    className="mb-1 block text-sm font-bold text-label-blue md:hidden"
                  >
                    Gender (M/F)<span className="ml-0.5 text-red-600">*</span>
                  </label>
                  <PassengerIconField error={!!passengerErrors?.gender}>
                    <select
                      id={`passengers.${index}.gender`}
                      defaultValue=""
                      className={passengerFieldInputClass}
                      {...register(`passengers.${index}.gender` as const)}
                    >
                      <option value="" disabled>
                        Select
                      </option>
                      <option value="M">Male</option>
                      <option value="F">Female</option>
                      <option value="T">Trans</option>
                    </select>
                  </PassengerIconField>
                  {passengerErrors?.gender && (
                    <p className="mt-1 text-xs text-red-600">{passengerErrors.gender.message}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`passengers.${index}.age`}
                    className="mb-1 block text-sm font-bold text-label-blue md:hidden"
                  >
                    Age<span className="ml-0.5 text-red-600">*</span>
                  </label>
                  <PassengerIconField error={!!passengerErrors?.age}>
                    <input
                      id={`passengers.${index}.age`}
                      type="number"
                      min={0}
                      max={120}
                      className={passengerFieldInputClass}
                      {...register(`passengers.${index}.age` as const, {
                        onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                          const eligible = isAgeInChildRange(e.target.value);
                          setValue(`passengers.${index}.isChild`, eligible, {
                            shouldDirty: true,
                          });
                          if (!eligible) {
                            setValue(`passengers.${index}.birthOpt`, undefined, {
                              shouldDirty: true,
                            });
                          }
                        },
                      })}
                    />
                  </PassengerIconField>
                  {passengerErrors?.age && (
                    <p className="mt-1 text-xs text-red-600">{passengerErrors.age.message}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 md:h-[46px] md:justify-center">
                  <label
                    htmlFor={`passengers.${index}.isChild`}
                    className="text-sm font-bold text-label-blue md:hidden"
                  >
                    Child
                  </label>
                  <input
                    id={`passengers.${index}.isChild`}
                    type="checkbox"
                    aria-label="Child (set automatically from age)"
                    aria-readonly="true"
                    onClick={(e) => e.preventDefault()}
                    onKeyDown={(e) => e.preventDefault()}
                    title="Automatically checked for ages 5-11"
                    className="h-5 w-5 shrink-0 cursor-default rounded border-border-blue accent-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200"
                    {...register(`passengers.${index}.isChild` as const)}
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-sm font-bold text-label-blue md:hidden">
                    Birth Opt
                    {isChildValue && <span className="text-red-600">*</span>}
                  </label>
                  <div className="flex h-full items-center gap-3 pt-1 md:pt-2.5">
                    <label
                      className={`flex items-center gap-1 text-sm ${
                        isChildValue ? "text-slate-700" : "text-slate-400"
                      }`}
                    >
                      <input
                        type="radio"
                        value="YES"
                        aria-label={`Passenger ${index + 1} Birth Opt Yes`}
                        disabled={!isChildValue}
                        className="h-4 w-4 accent-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                        {...register(`passengers.${index}.birthOpt` as const)}
                      />
                      Yes
                    </label>
                    <label
                      className={`flex items-center gap-1 text-sm ${
                        isChildValue ? "text-slate-700" : "text-slate-400"
                      }`}
                    >
                      <input
                        type="radio"
                        value="NO"
                        aria-label={`Passenger ${index + 1} Birth Opt No`}
                        disabled={!isChildValue}
                        className="h-4 w-4 accent-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                        {...register(`passengers.${index}.birthOpt` as const)}
                      />
                      No
                    </label>
                  </div>
                  {passengerErrors?.birthOpt && (
                    <p className="mt-1 text-xs text-red-600">{passengerErrors.birthOpt.message}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`passengers.${index}.choice`}
                    className="mb-1 block text-sm font-bold text-label-blue md:hidden"
                  >
                    Choice If Any
                  </label>
                  <PassengerIconField>
                    <select
                      id={`passengers.${index}.choice`}
                      defaultValue=""
                      className={passengerFieldInputClass}
                      {...register(`passengers.${index}.choice` as const)}
                    >
                      <option value="">Select choice</option>
                      {PASSENGER_CHOICES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </PassengerIconField>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-bold text-label-blue md:hidden">
                    Other Details
                  </label>
                  <button
                    type="button"
                    disabled={choiceValue !== "Others"}
                    onClick={() => {
                      setOtherDetailsDraft(getValues(`passengers.${index}.otherDetails`) ?? "");
                      setOtherDetailsIndex(index);
                    }}
                    aria-label={`View or edit other details for passenger ${index + 1}`}
                    className={`flex h-[42px] w-full items-center justify-between gap-2 rounded-lg border px-3 shadow-sm ${
                      choiceValue === "Others"
                        ? "border-border-blue bg-white hover:bg-blue-50"
                        : "cursor-not-allowed border-border-blue/50 bg-slate-50"
                    }`}
                  >
                    <span className="truncate text-left text-sm font-medium text-input-value">
                      {otherDetailsValue}
                    </span>
                    <EyeIcon
                      className={`h-4 w-4 shrink-0 ${
                        choiceValue === "Others" ? "text-icon-blue" : "text-slate-300"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center md:justify-center md:pt-0.5">
                  <button
                    type="button"
                    disabled={fields.length <= 1}
                    onClick={() => remove(index)}
                    className="inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-300"
                  >
                    <TrashIcon className="h-4 w-4" />
                    <span className="md:hidden">Remove passenger {index + 1}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={fields.length >= 6}
            onClick={() => append(emptyPassenger())}
            className="inline-flex items-center gap-1.5 rounded-md border border-blue-700 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400 disabled:hover:bg-transparent"
          >
            <PlusIcon className="h-4 w-4" />
            Add Passenger
          </button>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              fields.length >= 6
                ? "bg-amber-100 text-amber-800"
                : "bg-blue-50 text-blue-700"
            }`}
          >
            {fields.length >= 6
              ? "Maximum of 6 passengers reached"
              : `${fields.length} of 6 passengers added`}
          </span>
        </div>

        {otherDetailsIndex !== null && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="other-details-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
          >
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
              <div className="mb-4 flex items-center justify-between">
                <h3 id="other-details-title" className="text-lg font-bold text-label-blue">
                  Other Details – Passenger {otherDetailsIndex + 1}
                </h3>
                <button
                  type="button"
                  onClick={() => setOtherDetailsIndex(null)}
                  aria-label="Close"
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  ✕
                </button>
              </div>

              <div className="relative">
                <textarea
                  autoFocus
                  rows={4}
                  maxLength={200}
                  value={otherDetailsDraft}
                  onChange={(e) => setOtherDetailsDraft(e.target.value)}
                  className={`${inputClass} resize-none pb-6`}
                />
                <span className="pointer-events-none absolute bottom-2 right-3 text-xs text-placeholder-blue">
                  {otherDetailsDraft.length}/200
                </span>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setOtherDetailsIndex(null)}
                  className="rounded-md border border-blue-700 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setValue(`passengers.${otherDetailsIndex}.otherDetails`, otherDetailsDraft, {
                      shouldDirty: true,
                    });
                    setOtherDetailsIndex(null);
                  }}
                  className="rounded-md bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </Section>

      {/* Return journey */}
      <Section title="Onward / Return Journey Details" icon={<TrainIcon className="h-5 w-5" />}>
        <label className="mb-4 flex cursor-pointer items-start gap-2">
          <input
            id="hasReturn"
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-400"
            {...register("hasReturn")}
          />
          <span>
            <span className="block text-sm font-medium text-slate-800">
              Add Onward / Return Journey Details
            </span>
            <span className="block text-xs text-slate-500">
              Tick this if you want to book a return journey
            </span>
          </span>
        </label>

        {hasReturn && (
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              label="Train No. & Name"
              htmlFor="retTrainNoName"
              required
              error={errors.retTrainNoName?.message}
              icon={<TrainIcon className="h-4 w-4" />}
            >
              <input
                id="retTrainNoName"
                placeholder="e.g. 12952 - New Delhi Rajdhani"
                className={`${inputWithIconClass} ${errors.retTrainNoName ? errorInputClass : ""}`}
                {...register("retTrainNoName")}
              />
            </FormField>
            <FormField
              label="Date of Journey"
              htmlFor="retDateOfJourney"
              required
              error={errors.retDateOfJourney?.message}
              icon={<CalendarIcon className="h-4 w-4" />}
            >
              <input
                id="retDateOfJourney"
                type="date"
                className={`${inputWithIconClass} ${errors.retDateOfJourney ? errorInputClass : ""}`}
                {...register("retDateOfJourney")}
              />
            </FormField>
            <FormField
              label="Issue Date"
              htmlFor="retIssueDate"
              error={errors.retIssueDate?.message}
              icon={<CalendarIcon className="h-4 w-4" />}
            >
              <input
                id="retIssueDate"
                type="date"
                className={`${inputWithIconClass} ${errors.retIssueDate ? errorInputClass : ""}`}
                {...register("retIssueDate")}
              />
            </FormField>
            <FormField
              label="Station From"
              htmlFor="retStationFrom"
              required
              error={errors.retStationFrom?.message}
              icon={<MapPinIcon className="h-4 w-4" />}
            >
              <input
                id="retStationFrom"
                placeholder="Enter station"
                className={`${inputWithIconClass} ${errors.retStationFrom ? errorInputClass : ""}`}
                {...register("retStationFrom")}
              />
            </FormField>
            <FormField
              label="To"
              htmlFor="retStationTo"
              required
              error={errors.retStationTo?.message}
              icon={<MapPinIcon className="h-4 w-4" />}
            >
              <input
                id="retStationTo"
                placeholder="Enter station"
                className={`${inputWithIconClass} ${errors.retStationTo ? errorInputClass : ""}`}
                {...register("retStationTo")}
              />
            </FormField>

            <FormField label="Class" htmlFor="retClass" required error={errors.retClass?.message} icon={<SeatIcon className="h-4 w-4" />}>
              <select
                id="retClass"
                defaultValue=""
                className={`${inputWithIconClass} ${errors.retClass ? errorInputClass : ""}`}
                {...register("retClass")}
              >
                <option value="" disabled>
                  Select Class
                </option>
                {TRAIN_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              label="Brd. At"
              htmlFor="retBoardingAt"
              error={errors.retBoardingAt?.message}
              icon={<ClockIcon className="h-4 w-4" />}
            >
              <input
                id="retBoardingAt"
                className={`${inputWithIconClass} ${errors.retBoardingAt ? errorInputClass : ""}`}
                {...register("retBoardingAt")}
              />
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
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <FormField
            label="Name of Applicant"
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
            label="Full Address"
            htmlFor="applicantAddress"
            required
            error={errors.applicantAddress?.message}
          >
            <textarea
              id="applicantAddress"
              rows={1}
              className={`${inputClass} ${errors.applicantAddress ? errorInputClass : ""}`}
              {...register("applicantAddress")}
            />
          </FormField>
        </div>
      </Section>

      {/* Fare Details */}
      <FareDetails
        register={register}
        adultCount={adultCount}
        childCount={childCount}
        fairsAdult={fairsAdult}
        faresChild={faresChild}
        calculativeAmt={calculativeAmt}
        totalTentativeAmt={totalTentativeAmt}
      />

      {/* Applicant contact & signature */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField
          label="Tel. No. / Mobile No."
          htmlFor="applicantMobile"
          required
          error={errors.applicantMobile?.message}
          icon={<PhoneIcon className="h-4 w-4" />}
        >
          <input
            id="applicantMobile"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            className={`${inputWithIconClass} ${errors.applicantMobile ? errorInputClass : ""}`}
            {...register("applicantMobile")}
          />
        </FormField>
        <FormField label="Date" htmlFor="applicantDate" icon={<CalendarIcon className="h-4 w-4" />}>
          <input
            id="applicantDate"
            readOnly
            value={formatDisplayDate(bookingDate)}
            className={`${inputWithIconClass} bg-slate-100`}
          />
        </FormField>
        <FormField
          label="Signature of the Applicant"
          htmlFor="consentName"
          required
          error={errors.consentName?.message}
          icon={<PencilIcon className="h-4 w-4" />}
        >
          <input
            id="consentName"
            className={`${inputWithIconClass} ${errors.consentName ? errorInputClass : ""}`}
            {...register("consentName")}
          />
        </FormField>
      </div>

      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
        <button
          type="button"
          onClick={handlePrintOrderForm}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-blue-700 px-6 py-3 text-base font-semibold text-blue-700 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2"
        >
          <PrinterIcon className="h-4 w-4" />
          Print Order Form
        </button>
        <button
          type="button"
          onClick={handlePrintReservationForm}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-blue-700 px-6 py-3 text-base font-semibold text-blue-700 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2"
        >
          <PrinterIcon className="h-4 w-4" />
          Print Reservation Form
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-blue-700 px-6 py-3 text-base font-semibold text-blue-700 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2"
        >
          <RotateCcwIcon className="h-4 w-4" />
          Reset
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-700 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-blue-300"
        >
          <SendIcon className="h-4 w-4" />
          {isSubmitting ? "Submitting…" : "Submit"}
        </button>
      </div>
    </form>

    {printMode === "order" && printData && (
      <PrintOrderForm data={printData} orderDate={todayISO()} />
    )}
    {printMode === "reservation" && printData && (
      <PrintReservationForm data={printData} orderDate={todayISO()} />
    )}
    </>
  );
}

function PassengerIconField({
  error,
  children,
}: {
  error?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex items-stretch overflow-hidden rounded-lg border bg-white shadow-sm focus-within:ring-2 ${
        error
          ? "border-red-400 focus-within:border-red-500 focus-within:ring-red-200"
          : "border-border-blue focus-within:border-blue-600 focus-within:ring-blue-100"
      }`}
    >
      {children}
    </div>
  );
}

const passengerFieldInputClass =
  "w-full min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 font-medium text-input-value placeholder:font-normal placeholder:text-placeholder-blue focus:outline-none focus:ring-0";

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
    <div className="rounded-xl border border-green-200 bg-green-50 p-6 text-center shadow-sm sm:p-8">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-600 text-2xl text-white">
        ✓
      </div>
      <h2 className="mb-1 text-xl font-bold text-slate-900">Booking Received</h2>
      <p className="mb-4 text-slate-600">
        Your order number is
        <span className="ml-2 font-mono text-lg font-bold text-blue-800">{orderNo}</span>
      </p>
      <div className="mx-auto mb-6 max-w-md space-y-1 rounded-lg border border-slate-200 bg-white p-4 text-left text-sm text-slate-700">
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
        className="inline-flex items-center justify-center rounded-md bg-blue-700 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
      >
        Make Another Booking
      </button>
    </div>
  );
}
