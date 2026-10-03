"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, useFieldArray, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  myBookingsJourneySchema,
  additionalDetailsSchema,
  TRAIN_CLASSES,
  BOOKING_TYPES,
  PAYMENT_MODES,
  PASSENGER_CHOICES,
  type BookingFormInput,
  type MyBookingsJourneyInput,
  type MyBookingsJourneyValues,
  type AdditionalDetailsInput,
  type AdditionalDetailsValues,
  type FinalStatusValue,
} from "@/lib/validation";
import type { BookingListItem } from "@/lib/bookingMapper";
import { resolveClass, toPrintFormData } from "@/lib/bookingData";
import { isAgeInChildRange, passengerTableGridCols } from "@/lib/passengerTable";
import { computeFareTotals } from "@/lib/fareCalculations";
import { saveJourneyChanges, saveAdditionalDetails, setBookingStatus, saveDueAmount } from "@/app/actions/myBookings";
import type { PartyMasterItem } from "@/app/actions/partyMaster";
import { FormField, Section, inputClass, inputWithIconClass, errorInputClass } from "@/components/FormField";
import { FareDetails } from "@/components/FareDetails";
import { AddPartyNameModal } from "@/components/AddPartyNameModal";
import { DueAdvanceModal } from "@/components/DueAdvanceModal";
import { PrintOrderForm } from "@/components/PrintOrderForm";
import { PrintReservationForm } from "@/components/PrintReservationForm";
import { usePrintOutput } from "@/components/print/usePrintOutput";
import { StatusBadge } from "@/components/mybookings/StatusBadge";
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
  UserIcon,
  PhoneIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  EyeIcon,
  CardIcon,
  InfoIcon,
  TagIcon,
  PrinterIcon,
  CheckCircleIcon,
  XCircleIcon,
  HourglassIcon,
  TicketIcon,
} from "@/components/icons";

type EditableSection = "journey" | "passenger" | "return" | "applicant" | "fare";

function classToFields(storedClass: string): { cls: string; other: string } {
  return (TRAIN_CLASSES as readonly string[]).includes(storedClass)
    ? { cls: storedClass, other: "" }
    : { cls: "Other", other: storedClass };
}

function toDateInputValue(iso: string | null): string {
  return iso ? iso.slice(0, 10) : "";
}

function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "";
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function toJourneyDefaultValues(b: BookingListItem): MyBookingsJourneyInput {
  const out = classToFields(b.outClass);
  const ret = b.retClass ? classToFields(b.retClass) : { cls: "", other: "" };
  return {
    bookingDate: toDateInputValue(b.bookingDate),
    advance: b.advance ?? "",
    dueAmount: b.dueAmount ?? "",
    paymentMode: (b.paymentMode ?? "") as MyBookingsJourneyInput["paymentMode"],
    partyName: b.partyName ?? "",
    farePerAdultPax: b.farePerAdultPax ?? "",
    farePerChildPax: b.farePerChildPax ?? "",
    serviceChargePerPax: b.serviceChargePerPax ?? "",

    outTrainNoName: b.outTrainNoName,
    outDateOfJourney: toDateInputValue(b.outDateOfJourney),
    outIssueDate: toDateInputValue(b.outIssueDate),
    outClass: out.cls as MyBookingsJourneyInput["outClass"],
    outClassOther: out.other,
    outBerths: b.outBerths ?? "",
    outStationFrom: b.outStationFrom,
    outStationTo: b.outStationTo,
    outBoardingAt: b.outBoardingAt ?? "",
    outReservationUpto: b.outReservationUpto ?? "",
    bookingType: b.bookingType as MyBookingsJourneyInput["bookingType"],
    journeyRequirements: b.journeyRequirements ?? "",

    passengers: b.passengers.map((p) => ({
      name: p.name,
      age: p.age,
      gender: p.gender as "M" | "F" | "T",
      isChild: p.age >= 5 && p.age <= 11,
      birthOpt: p.birthOpt === true ? "YES" : p.birthOpt === false ? "NO" : undefined,
      choice: (p.choice ?? undefined) as MyBookingsJourneyInput["passengers"][number]["choice"],
      otherDetails: p.otherDetails ?? "",
    })),

    hasReturn: b.hasReturn,
    retTrainNoName: b.retTrainNoName ?? "",
    retDateOfJourney: toDateInputValue(b.retDateOfJourney),
    retIssueDate: toDateInputValue(b.retIssueDate),
    retClass: (b.hasReturn && ret.cls ? ret.cls : undefined) as MyBookingsJourneyInput["retClass"],
    retClassOther: ret.other,
    retStationFrom: b.retStationFrom ?? "",
    retStationTo: b.retStationTo ?? "",
    retBoardingAt: b.retBoardingAt ?? "",

    applicantName: b.applicantName,
    applicantAddress: b.applicantAddress,
    applicantMobile: b.applicantMobile,
    consentName: b.consentName,
  };
}

function toAdditionalDefaultValues(b: BookingListItem): AdditionalDetailsInput {
  return {
    issueDate: b.issueDate ? toDateInputValue(b.issueDate) : "",
    pnrNumber: b.pnrNumber ?? "",
    ticketAmount: b.ticketAmount ?? "",
  };
}

export function BookingDetailView({
  booking,
  parties: initialParties,
  forceReadOnly,
  onUpdated,
  onCollapse,
}: {
  booking: BookingListItem;
  parties: PartyMasterItem[];
  forceReadOnly: boolean;
  onUpdated?: (updated: BookingListItem) => void;
  /** Present when rendered inline under a table row; the row's Edit button collapses it. */
  onCollapse?: () => void;
}) {
  const [currentBooking, setCurrentBooking] = useState(booking);
  const [parties, setParties] = useState(initialParties);
  const [editing, setEditing] = useState<EditableSection | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showAddPartyModal, setShowAddPartyModal] = useState(false);
  const [showDueModal, setShowDueModal] = useState(false);
  const [dueError, setDueError] = useState<string | null>(null);
  const [otherDetailsIndex, setOtherDetailsIndex] = useState<number | null>(null);
  const [otherDetailsDraft, setOtherDetailsDraft] = useState("");
  const [showJourneyRemarksModal, setShowJourneyRemarksModal] = useState(false);
  const [journeyRemarksDraft, setJourneyRemarksDraft] = useState("");
  const [cancellationRemarks, setCancellationRemarks] = useState(currentBooking.cancellationRemarks ?? "");
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState<FinalStatusValue | null>(null);
  const { printMode, printData, triggerPrint } = usePrintOutput();

  const isEditable =
    !forceReadOnly &&
    (currentBooking.status === "PENDING_APPROVAL" || currentBooking.status === "IN_PROGRESS");
  const showAdditionalDetails = currentBooking.status !== "PENDING_APPROVAL";
  const hasExistingAdvance = Number(currentBooking.advance ?? 0) > 0;
  const canEdit = (section: EditableSection) => isEditable && editing === section;

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    getValues,
    setError,
    formState: { errors },
  } = useForm<MyBookingsJourneyInput, unknown, MyBookingsJourneyValues>({
    resolver: zodResolver(myBookingsJourneySchema),
    defaultValues: toJourneyDefaultValues(currentBooking),
  });
  const { fields, append, remove } = useFieldArray({ control, name: "passengers" });

  const hasReturn = watch("hasReturn");
  const outClass = watch("outClass");
  const retClass = watch("retClass");
  const bookingDate = watch("bookingDate");
  const journeyRequirements = watch("journeyRequirements");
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

  const {
    register: registerAdditional,
    getValues: getAdditionalValues,
    trigger: triggerAdditional,
    formState: { errors: additionalErrors, isValid: additionalIsValid },
  } = useForm<AdditionalDetailsInput, unknown, AdditionalDetailsValues>({
    resolver: zodResolver(additionalDetailsSchema),
    defaultValues: toAdditionalDefaultValues(currentBooking),
    mode: "onChange",
  });

  const applyUpdate = (updated: BookingListItem) => {
    setCurrentBooking(updated);
    onUpdated?.(updated);
  };

  const onSaveJourney: SubmitHandler<MyBookingsJourneyValues> = async (values) => {
    setSubmitError(null);
    setIsSaving(true);
    try {
      const result = await saveJourneyChanges(currentBooking.id, values);
      if (result.success) {
        applyUpdate(result.booking);
        reset(toJourneyDefaultValues(result.booking));
        setEditing(null);
      } else {
        setSubmitError(result.error);
        if (result.fieldErrors) {
          for (const [path, message] of Object.entries(result.fieldErrors)) {
            setError(path as keyof MyBookingsJourneyInput, { message });
          }
        }
      }
    } catch {
      setSubmitError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const cancelSectionEdit = () => {
    reset(toJourneyDefaultValues(currentBooking));
    setSubmitError(null);
    setEditing(null);
  };

  const toggleSectionEdit = (section: EditableSection) => {
    if (editing === section) {
      cancelSectionEdit();
    } else {
      setEditing(section);
    }
  };

  const handleMarkStatus = async (status: FinalStatusValue) => {
    setStatusError(null);
    const valid = await triggerAdditional();
    if (!valid) {
      setStatusError("Issue Date, PNR Number and Ticket Amount are required first.");
      return;
    }
    setStatusBusy(status);
    try {
      const additionalResult = await saveAdditionalDetails(
        currentBooking.id,
        getAdditionalValues() as AdditionalDetailsValues
      );
      if (!additionalResult.success) {
        setStatusError(additionalResult.error);
        return;
      }
      const result = await setBookingStatus(currentBooking.id, {
        status,
        cancellationRemarks: status === "CANCELLED" ? cancellationRemarks : undefined,
      });
      if (result.success) {
        applyUpdate(result.booking);
      } else {
        setStatusError(result.error);
      }
    } catch {
      setStatusError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setStatusBusy(null);
    }
  };

  const printSnapshot = () => ({ ...toPrintFormData(currentBooking), ...getValues() } as BookingFormInput);
  const handlePrintOrderForm = () => triggerPrint("order", printSnapshot());
  const handlePrintReservationForm = () => triggerPrint("reservation", printSnapshot());

  const advanceValue = getValues("advance");
  const advanceMissing =
    advanceValue === undefined ||
    advanceValue === null ||
    `${advanceValue}`.trim() === "" ||
    Number.isNaN(Number(advanceValue)) ||
    Number(advanceValue) <= 0;
  const canSaveJourney = currentBooking.status === "PENDING_APPROVAL" ? !advanceMissing : true;

  const sectionEditButton = (section: EditableSection, label: string) => {
    if (!isEditable) {
      return (
        <button type="button" disabled className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-300">
          <PencilIcon className="h-3.5 w-3.5" />
          {label}
        </button>
      );
    }
    const active = editing === section;
    return (
      <button
        type="button"
        onClick={() => toggleSectionEdit(section)}
        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold ${
          active ? "border-slate-300 text-slate-700 hover:bg-slate-50" : "border-blue-700 text-blue-700 hover:bg-blue-50"
        }`}
      >
        <PencilIcon className="h-3.5 w-3.5" />
        {active ? "Cancel edit" : label}
      </button>
    );
  };

  const fieldDisabled = (section: EditableSection) => !canEdit(section);

  return (
    <div className="space-y-4">
      {!onCollapse && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-slate-500">
            <Link href="/my-bookings" className="text-blue-700 hover:underline">
              My Bookings
            </Link>
            <span>/</span>
            <span className="font-medium text-slate-700">Order No. {currentBooking.orderNo}</span>
          </nav>
          <StatusBadge status={currentBooking.status} />
        </div>
      )}

      {submitError && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {submitError}
        </div>
      )}
      {dueError && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {dueError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSaveJourney)} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-4">
            <Section
              title="Journey Details"
              icon={<TrainIcon className="h-5 w-5" />}
              action={sectionEditButton("journey", "Edit Journey Details")}
            >
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField label="Order No." htmlFor="orderNo" icon={<HashIcon className="h-4 w-4" />}>
                  <input id="orderNo" disabled value={currentBooking.orderNo} className={`${inputWithIconClass} bg-slate-100 font-mono font-semibold text-blue-800`} />
                </FormField>
                <FormField label="B. Date" htmlFor="bookingDate" required error={errors.bookingDate?.message} icon={<CalendarIcon className="h-4 w-4" />}>
                  <input id="bookingDate" type="date" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.bookingDate ? errorInputClass : ""}`} {...register("bookingDate")} />
                </FormField>
                <FormField
                  label="Advance"
                  htmlFor="advance"
                  required={currentBooking.status === "PENDING_APPROVAL"}
                  error={
                    errors.advance?.message ??
                    (currentBooking.status === "PENDING_APPROVAL" && advanceMissing ? "Advance is required to save changes." : undefined)
                  }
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
                        disabled={!canEdit("journey") || hasExistingAdvance}
                        className={`${inputWithIconClass} ${currentBooking.status === "PENDING_APPROVAL" && advanceMissing ? errorInputClass : ""}`}
                        {...register("advance")}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!isEditable}
                      onClick={() => setShowDueModal(true)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-blue-700 bg-white px-3 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300"
                    >
                      <PlusIcon className="h-4 w-4" />
                      Due
                    </button>
                  </div>
                </FormField>
                <FormField label="Payment Mode" htmlFor="paymentMode" required error={errors.paymentMode?.message} icon={<CardIcon className="h-4 w-4" />}>
                  <select id="paymentMode" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.paymentMode ? errorInputClass : ""}`} {...register("paymentMode")}>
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
                    <select id="partyName" disabled={fieldDisabled("journey")} className={`${inputClass} flex-1`} {...register("partyName")}>
                      <option value="">Select party</option>
                      {parties.map((p) => (
                        <option key={p.id} value={p.partyName}>
                          {p.partyName}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={fieldDisabled("journey")}
                      onClick={() => setShowAddPartyModal(true)}
                      aria-label="Add party name"
                      title="Add party name"
                      className="inline-flex w-11 shrink-0 items-center justify-center rounded-lg border border-blue-700 bg-white text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300"
                    >
                      <PlusIcon className="h-4 w-4" />
                    </button>
                  </div>
                </FormField>
                <FormField label="Train No. & Name" htmlFor="outTrainNoName" required error={errors.outTrainNoName?.message} icon={<TrainIcon className="h-4 w-4" />}>
                  <input id="outTrainNoName" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.outTrainNoName ? errorInputClass : ""}`} {...register("outTrainNoName")} />
                </FormField>
                <FormField label="Station From" htmlFor="outStationFrom" required error={errors.outStationFrom?.message} icon={<MapPinIcon className="h-4 w-4" />}>
                  <input id="outStationFrom" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.outStationFrom ? errorInputClass : ""}`} {...register("outStationFrom")} />
                </FormField>
                <FormField label="To" htmlFor="outStationTo" required error={errors.outStationTo?.message} icon={<MapPinIcon className="h-4 w-4" />}>
                  <input id="outStationTo" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.outStationTo ? errorInputClass : ""}`} {...register("outStationTo")} />
                </FormField>
                <FormField label="Date of Journey" htmlFor="outDateOfJourney" required error={errors.outDateOfJourney?.message} icon={<CalendarIcon className="h-4 w-4" />}>
                  <input id="outDateOfJourney" type="date" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.outDateOfJourney ? errorInputClass : ""}`} {...register("outDateOfJourney")} />
                </FormField>
                <FormField label="No. of Berth(s) / Seats" htmlFor="outBerths" error={errors.outBerths?.message} icon={<SeatIcon className="h-4 w-4" />}>
                  <input id="outBerths" type="number" min={0} disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.outBerths ? errorInputClass : ""}`} {...register("outBerths")} />
                </FormField>
                <FormField label="Class" htmlFor="outClass" required error={errors.outClass?.message} icon={<SeatIcon className="h-4 w-4" />}>
                  <select id="outClass" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.outClass ? errorInputClass : ""}`} {...register("outClass")}>
                    {TRAIN_CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </FormField>
                {outClass === "Other" && (
                  <FormField label="Specify Class" htmlFor="outClassOther" required error={errors.outClassOther?.message}>
                    <input id="outClassOther" disabled={fieldDisabled("journey")} className={`${inputClass} ${errors.outClassOther ? errorInputClass : ""}`} {...register("outClassOther")} />
                  </FormField>
                )}
                <FormField label="Boarding At" htmlFor="outBoardingAt" error={errors.outBoardingAt?.message} icon={<ClockIcon className="h-4 w-4" />}>
                  <input id="outBoardingAt" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.outBoardingAt ? errorInputClass : ""}`} {...register("outBoardingAt")} />
                </FormField>
                <FormField label="Reservation Upto" htmlFor="outReservationUpto" error={errors.outReservationUpto?.message} icon={<FlagIcon className="h-4 w-4" />}>
                  <input id="outReservationUpto" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.outReservationUpto ? errorInputClass : ""}`} {...register("outReservationUpto")} />
                </FormField>
                <FormField label="Type of Booking" htmlFor="bookingType" required error={errors.bookingType?.message} icon={<TagIcon className="h-4 w-4" />}>
                  <select id="bookingType" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.bookingType ? errorInputClass : ""}`} {...register("bookingType")}>
                    {BOOKING_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </FormField>
                <div>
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
                    <span className="truncate text-sm font-medium text-input-value">{journeyRequirements}</span>
                    <EyeIcon className="h-4 w-4 shrink-0 text-icon-blue" />
                  </button>
                </div>
                <FormField label="Issue Date" htmlFor="outIssueDate" error={errors.outIssueDate?.message} icon={<CalendarIcon className="h-4 w-4" />}>
                  <input id="outIssueDate" type="date" disabled={fieldDisabled("journey")} className={`${inputWithIconClass} ${errors.outIssueDate ? errorInputClass : ""}`} {...register("outIssueDate")} />
                </FormField>
              </div>
            </Section>

            <Section title="Passenger Details" icon={<UsersIcon className="h-5 w-5" />} action={sectionEditButton("passenger", "Edit")}>
              <div className="overflow-x-auto">
                <div className="min-w-0 md:min-w-[760px]">
                  <div className={`hidden gap-3 border-b border-border-blue/40 pb-2 text-xs font-bold uppercase tracking-wide text-label-blue md:grid ${passengerTableGridCols}`}>
                    <div>Sr. No.</div>
                    <div>Passenger Name</div>
                    <div>Gender (M/F)</div>
                    <div>Age</div>
                    <div className="text-center">Child</div>
                    <div>Birth Opt</div>
                    <div>Choice If Any</div>
                    <div>Other Details</div>
                    <div>Action</div>
                  </div>

                  <div className="divide-y divide-slate-100 md:divide-y-0">
                    {fields.map((field, index) => {
                      const passengerErrors = errors.passengers?.[index];
                      const ageValue = watch(`passengers.${index}.age`);
                      const isChildValue = isAgeInChildRange(ageValue === undefined || ageValue === null ? "" : String(ageValue));
                      const choiceValue = watch(`passengers.${index}.choice`);
                      const passengerDisabled = fieldDisabled("passenger");
                      return (
                        <div
                          key={field.id}
                          className={`grid grid-cols-1 gap-3 py-3 md:items-center md:gap-3 md:border-b md:border-slate-100 ${passengerTableGridCols}`}
                        >
                          <div className="hidden text-sm text-slate-500 md:block">{index + 1}</div>

                          <div>
                            <label htmlFor={`passengers.${index}.name`} className="mb-1 block text-sm font-bold text-label-blue md:hidden">
                              Passenger Name
                            </label>
                            <PassengerField error={!!passengerErrors?.name}>
                              <input id={`passengers.${index}.name`} maxLength={30} disabled={passengerDisabled} className={`${passengerFieldInputClass} uppercase`} {...register(`passengers.${index}.name` as const)} />
                            </PassengerField>
                            {passengerErrors?.name && <p className="mt-1 text-xs text-red-600">{passengerErrors.name.message}</p>}
                          </div>

                          <div>
                            <label htmlFor={`passengers.${index}.gender`} className="mb-1 block text-sm font-bold text-label-blue md:hidden">
                              Gender (M/F)
                            </label>
                            <PassengerField error={!!passengerErrors?.gender}>
                              <select id={`passengers.${index}.gender`} disabled={passengerDisabled} className={passengerFieldInputClass} {...register(`passengers.${index}.gender` as const)}>
                                <option value="M">Male</option>
                                <option value="F">Female</option>
                                <option value="T">Trans</option>
                              </select>
                            </PassengerField>
                            {passengerErrors?.gender && <p className="mt-1 text-xs text-red-600">{passengerErrors.gender.message}</p>}
                          </div>

                          <div>
                            <label htmlFor={`passengers.${index}.age`} className="mb-1 block text-sm font-bold text-label-blue md:hidden">
                              Age
                            </label>
                            <PassengerField error={!!passengerErrors?.age}>
                              <input
                                id={`passengers.${index}.age`}
                                type="number"
                                min={0}
                                max={120}
                                disabled={passengerDisabled}
                                className={passengerFieldInputClass}
                                {...register(`passengers.${index}.age` as const, {
                                  onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                                    const eligible = isAgeInChildRange(e.target.value);
                                    setValue(`passengers.${index}.isChild`, eligible, { shouldDirty: true });
                                    if (!eligible) {
                                      setValue(`passengers.${index}.birthOpt`, undefined, { shouldDirty: true });
                                    }
                                  },
                                })}
                              />
                            </PassengerField>
                            {passengerErrors?.age && <p className="mt-1 text-xs text-red-600">{passengerErrors.age.message}</p>}
                          </div>

                          <div className="flex items-center gap-1.5 md:justify-center">
                            <label htmlFor={`passengers.${index}.isChild`} className="text-sm font-bold text-label-blue md:hidden">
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
                            <div className="flex items-center gap-3">
                              <label className={`flex items-center gap-1 text-sm ${isChildValue ? "text-slate-700" : "text-slate-400"}`}>
                                <input
                                  type="radio"
                                  value="YES"
                                  aria-label={`Passenger ${index + 1} Birth Opt Yes`}
                                  disabled={!isChildValue || passengerDisabled}
                                  className="h-4 w-4 accent-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                                  {...register(`passengers.${index}.birthOpt` as const)}
                                />
                                Yes
                              </label>
                              <label className={`flex items-center gap-1 text-sm ${isChildValue ? "text-slate-700" : "text-slate-400"}`}>
                                <input
                                  type="radio"
                                  value="NO"
                                  aria-label={`Passenger ${index + 1} Birth Opt No`}
                                  disabled={!isChildValue || passengerDisabled}
                                  className="h-4 w-4 accent-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                                  {...register(`passengers.${index}.birthOpt` as const)}
                                />
                                No
                              </label>
                            </div>
                            {passengerErrors?.birthOpt && <p className="mt-1 text-xs text-red-600">{passengerErrors.birthOpt.message}</p>}
                          </div>

                          <div>
                            <label htmlFor={`passengers.${index}.choice`} className="mb-1 block text-sm font-bold text-label-blue md:hidden">
                              Choice If Any
                            </label>
                            <PassengerField>
                              <select id={`passengers.${index}.choice`} disabled={passengerDisabled} className={passengerFieldInputClass} {...register(`passengers.${index}.choice` as const)}>
                                <option value="">Select choice</option>
                                {PASSENGER_CHOICES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </PassengerField>
                          </div>

                          <div>
                            <label className="mb-1 block text-sm font-bold text-label-blue md:hidden">Other Details</label>
                            <button
                              type="button"
                              disabled={choiceValue !== "Others"}
                              onClick={() => {
                                setOtherDetailsDraft(getValues(`passengers.${index}.otherDetails`) ?? "");
                                setOtherDetailsIndex(index);
                              }}
                              aria-label={`View or edit other details for passenger ${index + 1}`}
                              className={`flex h-[42px] w-full items-center justify-between gap-2 rounded-lg border px-3 shadow-sm ${
                                choiceValue === "Others" ? "border-border-blue bg-white hover:bg-blue-50" : "cursor-not-allowed border-border-blue/50 bg-slate-50"
                              }`}
                            >
                              <span className="truncate text-sm text-input-value">{watch(`passengers.${index}.otherDetails`)}</span>
                              <EyeIcon className={`h-4 w-4 shrink-0 ${choiceValue === "Others" ? "text-icon-blue" : "text-slate-300"}`} />
                            </button>
                          </div>

                          <div className="flex items-center md:justify-center">
                            <button
                              type="button"
                              disabled={passengerDisabled || fields.length <= 1}
                              onClick={() => remove(index)}
                              aria-label={`Remove passenger ${index + 1}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-300"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {canEdit("passenger") && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={fields.length >= 6}
                    onClick={() => append({ name: "", age: "" as unknown as number, gender: "" as unknown as "M" | "F" | "T", isChild: false })}
                    className="inline-flex items-center gap-1.5 rounded-md border border-blue-700 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
                  >
                    <PlusIcon className="h-4 w-4" />
                    Add Passenger
                  </button>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${fields.length >= 6 ? "bg-amber-100 text-amber-800" : "bg-blue-50 text-blue-700"}`}>
                    {fields.length >= 6 ? "Maximum of 6 passengers reached" : `${fields.length} of 6 passengers added`}
                  </span>
                </div>
              )}
            </Section>

            {showAdditionalDetails && (
              <Section title="Additional Details" icon={<TicketIcon className="h-5 w-5" />}>
                <p className="-mt-1 mb-3 text-sm text-placeholder-blue">
                  {currentBooking.status === "IN_PROGRESS" ? "Mandatory for completion" : "Set by office staff"}
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <FormField label="Issue Date" htmlFor="issueDate" required error={additionalErrors.issueDate?.message}>
                    <input id="issueDate" type="date" disabled={currentBooking.status !== "IN_PROGRESS"} className={`${inputClass} ${additionalErrors.issueDate ? errorInputClass : ""}`} {...registerAdditional("issueDate")} />
                  </FormField>
                  <FormField label="PNR Number" htmlFor="pnrNumber" required error={additionalErrors.pnrNumber?.message}>
                    <input id="pnrNumber" placeholder="Enter PNR number" disabled={currentBooking.status !== "IN_PROGRESS"} className={`${inputClass} ${additionalErrors.pnrNumber ? errorInputClass : ""}`} {...registerAdditional("pnrNumber")} />
                  </FormField>
                  <FormField label="Ticket Amount" htmlFor="ticketAmount" required error={additionalErrors.ticketAmount?.message}>
                    <input id="ticketAmount" type="number" min={0} step="0.01" placeholder="Enter ticket amount" disabled={currentBooking.status !== "IN_PROGRESS"} className={`${inputClass} ${additionalErrors.ticketAmount ? errorInputClass : ""}`} {...registerAdditional("ticketAmount")} />
                  </FormField>
                </div>
                {currentBooking.status === "CANCELLED" && (
                  <div className="mt-4">
                    <FormField label="Cancellation Remarks" htmlFor="cancellationRemarksDisplay">
                      <textarea id="cancellationRemarksDisplay" disabled rows={2} value={currentBooking.cancellationRemarks ?? ""} className={inputClass} />
                    </FormField>
                  </div>
                )}
              </Section>
            )}
          </div>

          <div className="min-w-0 space-y-4">
            <Section title="Onward / Return Journey Details" icon={<TrainIcon className="h-5 w-5" />} action={sectionEditButton("return", "Edit")}>
              <label className={`mb-4 flex items-start gap-2 ${canEdit("return") ? "cursor-pointer" : ""}`}>
                <input id="hasReturn" type="checkbox" disabled={fieldDisabled("return")} className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-400" {...register("hasReturn")} />
                <span>
                  <span className="block text-sm font-medium text-slate-800">Add Onward / Return Journey Details</span>
                  <span className="block text-xs text-slate-500">Tick this if you want to book a return journey</span>
                </span>
              </label>

              {hasReturn ? (
                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                  <FormField label="Train No. & Name" htmlFor="retTrainNoName" required error={errors.retTrainNoName?.message} icon={<TrainIcon className="h-4 w-4" />}>
                    <input id="retTrainNoName" disabled={fieldDisabled("return")} className={`${inputWithIconClass} ${errors.retTrainNoName ? errorInputClass : ""}`} {...register("retTrainNoName")} />
                  </FormField>
                  <FormField label="Date of Journey" htmlFor="retDateOfJourney" required error={errors.retDateOfJourney?.message} icon={<CalendarIcon className="h-4 w-4" />}>
                    <input id="retDateOfJourney" type="date" disabled={fieldDisabled("return")} className={`${inputWithIconClass} ${errors.retDateOfJourney ? errorInputClass : ""}`} {...register("retDateOfJourney")} />
                  </FormField>
                  <FormField label="Issue Date" htmlFor="retIssueDate" error={errors.retIssueDate?.message} icon={<CalendarIcon className="h-4 w-4" />}>
                    <input id="retIssueDate" type="date" disabled={fieldDisabled("return")} className={`${inputWithIconClass} ${errors.retIssueDate ? errorInputClass : ""}`} {...register("retIssueDate")} />
                  </FormField>
                  <FormField label="Station From" htmlFor="retStationFrom" required error={errors.retStationFrom?.message} icon={<MapPinIcon className="h-4 w-4" />}>
                    <input id="retStationFrom" disabled={fieldDisabled("return")} className={`${inputWithIconClass} ${errors.retStationFrom ? errorInputClass : ""}`} {...register("retStationFrom")} />
                  </FormField>
                  <FormField label="To" htmlFor="retStationTo" required error={errors.retStationTo?.message} icon={<MapPinIcon className="h-4 w-4" />}>
                    <input id="retStationTo" disabled={fieldDisabled("return")} className={`${inputWithIconClass} ${errors.retStationTo ? errorInputClass : ""}`} {...register("retStationTo")} />
                  </FormField>
                  <FormField label="Class" htmlFor="retClass" required error={errors.retClass?.message} icon={<SeatIcon className="h-4 w-4" />}>
                    <select id="retClass" disabled={fieldDisabled("return")} className={`${inputWithIconClass} ${errors.retClass ? errorInputClass : ""}`} {...register("retClass")}>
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
                  <FormField label="Brd. At" htmlFor="retBoardingAt" error={errors.retBoardingAt?.message} icon={<ClockIcon className="h-4 w-4" />}>
                    <input id="retBoardingAt" disabled={fieldDisabled("return")} className={`${inputWithIconClass} ${errors.retBoardingAt ? errorInputClass : ""}`} {...register("retBoardingAt")} />
                  </FormField>
                  {retClass === "Other" && (
                    <FormField label="Specify Class" htmlFor="retClassOther" required error={errors.retClassOther?.message}>
                      <input id="retClassOther" disabled={fieldDisabled("return")} className={`${inputClass} ${errors.retClassOther ? errorInputClass : ""}`} {...register("retClassOther")} />
                    </FormField>
                  )}
                </div>
              ) : (
                <p className="border-t border-slate-100 pt-4 text-sm text-slate-500">No return journey added for this booking.</p>
              )}
            </Section>

            <Section title="Applicant Details" icon={<UserIcon className="h-5 w-5" />} action={sectionEditButton("applicant", "Edit")}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Name of Applicant" htmlFor="applicantName" required error={errors.applicantName?.message}>
                  <input id="applicantName" disabled={fieldDisabled("applicant")} className={`${inputClass} ${errors.applicantName ? errorInputClass : ""}`} {...register("applicantName")} />
                </FormField>
                <FormField label="Full Address" htmlFor="applicantAddress" required error={errors.applicantAddress?.message}>
                  <textarea id="applicantAddress" rows={1} disabled={fieldDisabled("applicant")} className={`${inputClass} ${errors.applicantAddress ? errorInputClass : ""}`} {...register("applicantAddress")} />
                </FormField>
                <FormField label="Tel. No. / Mobile No." htmlFor="applicantMobile" required error={errors.applicantMobile?.message} icon={<PhoneIcon className="h-4 w-4" />}>
                  <input id="applicantMobile" type="tel" inputMode="numeric" maxLength={10} disabled={fieldDisabled("applicant")} className={`${inputWithIconClass} ${errors.applicantMobile ? errorInputClass : ""}`} {...register("applicantMobile")} />
                </FormField>
                <FormField label="Date" htmlFor="applicantDate" icon={<CalendarIcon className="h-4 w-4" />}>
                  <input id="applicantDate" readOnly value={formatDisplayDate(bookingDate)} className={`${inputWithIconClass} bg-slate-100`} />
                </FormField>
                <FormField label="Signature of the Applicant" htmlFor="consentName" required error={errors.consentName?.message} icon={<PencilIcon className="h-4 w-4" />}>
                  <input id="consentName" disabled={fieldDisabled("applicant")} className={`${inputWithIconClass} ${errors.consentName ? errorInputClass : ""}`} {...register("consentName")} />
                </FormField>
              </div>
            </Section>

            <FareDetails
              register={register}
              adultCount={adultCount}
              childCount={childCount}
              fairsAdult={fairsAdult}
              faresChild={faresChild}
              calculativeAmt={calculativeAmt}
              totalTentativeAmt={totalTentativeAmt}
              disabled={fieldDisabled("fare")}
              headerAction={sectionEditButton("fare", "Edit")}
            />
          </div>
        </div>

        {statusError && (
          <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {statusError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-blue/40 pt-4">
          {onCollapse ? (
            <button type="button" onClick={onCollapse} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Collapse
            </button>
          ) : (
            <Link href="/my-bookings" className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Back to List
            </Link>
          )}

          <button type="button" onClick={handlePrintOrderForm} className="inline-flex items-center gap-2 rounded-md border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">
            <PrinterIcon className="h-4 w-4" />
            Print Order Form
          </button>
          <button type="button" onClick={handlePrintReservationForm} className="inline-flex items-center gap-2 rounded-md border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">
            <PrinterIcon className="h-4 w-4" />
            Print Reservation Form
          </button>

          {editing !== null && isEditable && (
            <button
              type="submit"
              disabled={isSaving || !canSaveJourney}
              className="rounded-md bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-300"
            >
              {isSaving ? "Saving…" : "Save Changes"}
            </button>
          )}

          {isEditable && currentBooking.status === "IN_PROGRESS" && (
            <>
              <input
                type="text"
                placeholder="Cancellation remarks (optional)"
                value={cancellationRemarks}
                onChange={(e) => setCancellationRemarks(e.target.value)}
                maxLength={200}
                className={`${inputClass} w-56`}
              />
              <button
                type="button"
                disabled={!additionalIsValid || statusBusy !== null}
                onClick={() => handleMarkStatus("CONFIRMED")}
                className="inline-flex items-center gap-1.5 rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-green-300"
              >
                <CheckCircleIcon className="h-4 w-4" />
                {statusBusy === "CONFIRMED" ? "Saving…" : "Mark as Confirmed"}
              </button>
              <button
                type="button"
                disabled={!additionalIsValid || statusBusy !== null}
                onClick={() => handleMarkStatus("CANCELLED")}
                className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300"
              >
                <XCircleIcon className="h-4 w-4" />
                {statusBusy === "CANCELLED" ? "Saving…" : "Mark as Cancelled"}
              </button>
              <button
                type="button"
                disabled={!additionalIsValid || statusBusy !== null}
                onClick={() => handleMarkStatus("WAITING_LIST")}
                className="inline-flex items-center gap-1.5 rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
              >
                <HourglassIcon className="h-4 w-4" />
                {statusBusy === "WAITING_LIST" ? "Saving…" : "Mark as Waiting List"}
              </button>
            </>
          )}
        </div>
      </form>

      {showAddPartyModal && (
        <AddPartyNameModal
          onClose={() => setShowAddPartyModal(false)}
          onAdded={(party) => {
            setParties((prev) => (prev.some((p) => p.id === party.id) ? prev : [...prev, party].sort((a, b) => a.partyName.localeCompare(b.partyName))));
            setValue("partyName", party.partyName, { shouldValidate: true, shouldDirty: true });
          }}
        />
      )}

      {showDueModal && (
        <DueAdvanceModal
          previouslyPaid={Number(currentBooking.advance ?? 0)}
          initialDueAmount={currentBooking.dueAmount ?? ""}
          alreadyConfirmed={currentBooking.dueConfirmed}
          requireConfirmation
          onCancel={() => setShowDueModal(false)}
          onSave={async (dueAmount, paymentConfirmed) => {
            const result = await saveDueAmount(currentBooking.id, dueAmount, paymentConfirmed);
            if (result.success) {
              applyUpdate(result.booking);
              setValue("dueAmount", dueAmount, { shouldDirty: true });
              setShowDueModal(false);
            } else {
              setDueError(result.error);
              setShowDueModal(false);
            }
          }}
        />
      )}

      {showJourneyRemarksModal && (
        <div role="dialog" aria-modal="true" aria-labelledby="journey-remarks-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 id="journey-remarks-title" className="text-lg font-bold text-label-blue">
                Journey Remarks
              </h3>
              <button type="button" onClick={() => setShowJourneyRemarksModal(false)} aria-label="Close" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                ✕
              </button>
            </div>
            <div className="relative">
              <textarea
                autoFocus
                rows={4}
                maxLength={200}
                disabled={!canEdit("journey")}
                value={journeyRemarksDraft}
                onChange={(e) => setJourneyRemarksDraft(e.target.value)}
                className={`${inputClass} resize-none pb-6`}
              />
              <span className="pointer-events-none absolute bottom-2 right-3 text-xs text-placeholder-blue">{journeyRemarksDraft.length}/200</span>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setShowJourneyRemarksModal(false)} className="rounded-md border border-blue-700 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">
                {canEdit("journey") ? "Cancel" : "Close"}
              </button>
              {canEdit("journey") && (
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
              )}
            </div>
          </div>
        </div>
      )}

      {otherDetailsIndex !== null && (
        <div role="dialog" aria-modal="true" aria-labelledby="other-details-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 id="other-details-title" className="text-lg font-bold text-label-blue">
                Other Details – Passenger {otherDetailsIndex + 1}
              </h3>
              <button type="button" onClick={() => setOtherDetailsIndex(null)} aria-label="Close" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                ✕
              </button>
            </div>
            <div className="relative">
              <textarea
                autoFocus
                rows={4}
                maxLength={200}
                disabled={!canEdit("passenger")}
                value={otherDetailsDraft}
                onChange={(e) => setOtherDetailsDraft(e.target.value)}
                className={`${inputClass} resize-none pb-6`}
              />
              <span className="pointer-events-none absolute bottom-2 right-3 text-xs text-placeholder-blue">{otherDetailsDraft.length}/200</span>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setOtherDetailsIndex(null)} className="rounded-md border border-blue-700 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">
                {canEdit("passenger") ? "Cancel" : "Close"}
              </button>
              {canEdit("passenger") && (
                <button
                  type="button"
                  onClick={() => {
                    setValue(`passengers.${otherDetailsIndex}.otherDetails`, otherDetailsDraft, { shouldDirty: true });
                    setOtherDetailsIndex(null);
                  }}
                  className="rounded-md bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Save
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {printMode === "order" && printData && <PrintOrderForm data={printData} orderDate={new Date().toISOString().slice(0, 10)} />}
      {printMode === "reservation" && printData && <PrintReservationForm data={printData} orderDate={new Date().toISOString().slice(0, 10)} />}
    </div>
  );
}

function PassengerField({ error, children }: { error?: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`flex items-stretch overflow-hidden rounded-lg border bg-white shadow-sm focus-within:ring-2 ${
        error ? "border-red-400 focus-within:border-red-500 focus-within:ring-red-200" : "border-border-blue focus-within:border-blue-600 focus-within:ring-blue-100"
      }`}
    >
      {children}
    </div>
  );
}

const passengerFieldInputClass =
  "w-full min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 font-medium text-input-value placeholder:font-normal placeholder:text-placeholder-blue focus:outline-none focus:ring-0 disabled:bg-slate-50 disabled:text-slate-500";
