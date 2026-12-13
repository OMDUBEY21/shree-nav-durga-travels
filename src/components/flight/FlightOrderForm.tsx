"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch, type SubmitHandler, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveFlightOrder, type PaxRecordItem } from "@/app/actions/flight";
import { FormField, Section } from "@/components/FormField";
import { FlightTabs } from "@/components/nav/ReservationTabs";
import { PaxPickerModal } from "@/components/flight/PaxPickerModal";
import { FieldError, Options, SubHeading, fieldClass, iconFieldClass } from "@/components/flight/formParts";
import {
  DR_CR,
  DR_CR_LABELS,
  MAX_FLIGHT_PASSENGERS,
  buildSector,
  localToday,
  type FlightLookups,
} from "@/lib/flight/constants";
import { MONEY_PATTERN, computeDueAmount, fromPaise, toPaise } from "@/lib/flight/money";
import { flightOrderSchema, type FlightOrderInput, type FlightOrderValues } from "@/lib/flight/validation";
import {
  CalendarIcon,
  CardIcon,
  DocumentIcon,
  GlobeIcon,
  HashIcon,
  LayersIcon,
  MapPinIcon,
  PassportIcon,
  PencilIcon,
  PlaneIcon,
  PlusIcon,
  RupeeIcon,
  SearchIcon,
  SwapIcon,
  TagIcon,
  TrashIcon,
  UserIcon,
  UsersIcon,
} from "@/components/icons";

type Passenger = FlightOrderInput["passengers"][number];
type CountName = "adults" | "child" | "infant";
type MoneyName = "fare1" | "fare2" | "debitAmount" | "creditAmount" | "balanceAmount" | "advance" | "paidRs";

const PASSENGER_COLUMNS =
  "xl:grid-cols-[36px_110px_minmax(0,1.6fr)_170px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_48px]";

function emptyPassenger(): Passenger {
  return {
    salutation: "",
    name: "",
    dob: "",
    pnr: "",
    ticketNo: "",
    passportNo: "",
    passportIssueDate: "",
    passportExpiryDate: "",
    passportCountry: "",
  };
}

const isBlank = (p: Passenger) => Object.values(p).every((v) => !v);

function newOrderValues(): FlightOrderInput {
  const today = localToday();
  return {
    orderDate: today,
    bookingDate: today,
    airline: "",
    source: "",
    fromPlace: "",
    toPlace: "",
    travelDate: "",
    flightNo: "",
    onwardFlightNo: "",
    fareType: "",
    adults: 1,
    child: 0,
    infant: 0,
    hasReturn: false,
    returnDate: "",
    returnFlightNo: "",
    returnSource: "",
    returnFrom: "",
    returnTo: "",
    returnFareType: "",
    partyName: "",
    address: "",
    mobile: "",
    whatsapp: "",
    passengers: [emptyPassenger()],
    fare1: "0.00",
    fare2: "0.00",
    debitAmount: "0.00",
    creditAmount: "0.00",
    balanceAmount: "0.00",
    drCr: "" as FlightOrderInput["drCr"],
    advance: "0.00",
    paymentType: "",
    paymentTo: "",
    paymentDate: "",
    paidRs: "0.00",
    billNo: "",
    dueClearedOn: "",
    remarksJourney: "",
    remarksSource: "",
    remarksPayment: "",
  };
}

type Props = {
  lookups: FlightLookups;
  airlines: string[];
  countries: string[];
  parties: string[];
  /** Set when editing an existing order. */
  orderId?: number;
  initialValues?: FlightOrderInput;
  /** Expected ID of a new order. */
  nextId?: number;
};

export function FlightOrderForm({ lookups, airlines, countries, parties, orderId, initialValues, nextId }: Props) {
  const router = useRouter();
  const isEdit = orderId !== undefined;
  const [upcomingId, setUpcomingId] = useState(nextId ?? 0);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FlightOrderInput, unknown, FlightOrderValues>({
    resolver: zodResolver(flightOrderSchema),
    defaultValues: initialValues ?? newOrderValues(),
  });
  const { fields, append, remove, replace } = useFieldArray({ control, name: "passengers" });

  const [fromPlace, toPlace, travelDate, hasReturn, fare1, advance] = useWatch({
    control,
    name: ["fromPlace", "toPlace", "travelDate", "hasReturn", "fare1", "advance"],
  });
  const passengers = useWatch({ control, name: "passengers" });
  const sector = buildSector(fromPlace ?? "", toPlace ?? "");

  const countValue = (name: CountName) => Number(getValues(name)) || 0;

  /** Keeps the passenger rows in step with Adults + Child + Infant. Filled rows are never removed. */
  const syncRows = () => {
    const total = countValue("adults") + countValue("child") + countValue("infant");
    if (total < 1 || total > MAX_FLIGHT_PASSENGERS) return;
    const rows = [...getValues("passengers")];
    while (rows.length < total) rows.push(emptyPassenger());
    while (rows.length > total && isBlank(rows[rows.length - 1])) rows.pop();
    if (rows.length !== getValues("passengers").length) replace(rows);
  };

  const addPassenger = () => {
    append(emptyPassenger());
    setValue("adults", countValue("adults") + 1);
  };

  const removePassenger = (index: number) => {
    remove(index);
    const from = (["adults", "child", "infant"] as const).find((name) => countValue(name) > 0);
    if (from) setValue(from, countValue(from) - 1);
  };

  const fillFromRecord = (record: PaxRecordItem) => {
    const kept = getValues("passengers").filter((p) => !isBlank(p));
    const added = record.members.map((m) => ({ ...emptyPassenger(), name: m.name, dob: m.dob, passportNo: m.passportNo }));
    const rows = [...kept, ...added].slice(0, MAX_FLIGHT_PASSENGERS);
    replace(rows);
    const adults = rows.length - countValue("child") - countValue("infant");
    if (adults >= 0) setValue("adults", adults);
    else {
      setValue("adults", rows.length);
      setValue("child", 0);
      setValue("infant", 0);
    }
    setNotice(
      kept.length + added.length > MAX_FLIGHT_PASSENGERS
        ? `An order holds ${MAX_FLIGHT_PASSENGERS} passengers, so the rest of this record was left out.`
        : null
    );
    setShowPicker(false);
  };

  const resetForm = () => {
    reset(newOrderValues());
    setSubmitError(null);
    setNotice(null);
  };

  const onSubmit: SubmitHandler<FlightOrderValues> = async (values) => {
    setSubmitError(null);
    setSavedId(null);
    try {
      const result = await saveFlightOrder(orderId ?? null, values);
      if (!result.success) {
        setSubmitError(result.error);
        for (const [path, message] of Object.entries(result.fieldErrors ?? {})) {
          setError(path as FieldPath<FlightOrderInput>, { message });
        }
      } else if (isEdit) {
        router.push(`/flight-reservation/bookings/${result.id}`);
        router.refresh();
      } else {
        setSavedId(result.id);
        if (result.nextId) setUpcomingId(result.nextId);
        resetForm();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setSubmitError("We couldn't reach the server. Please check your connection and try again.");
    }
  };

  /** Money is typed as text and tidied to two decimals on leaving the field. */
  const money = (name: MoneyName) => ({
    id: name,
    type: "text",
    inputMode: "decimal" as const,
    autoComplete: "off",
    className: iconFieldClass(errors[name], "text-right tabular-nums"),
    ...register(name, {
      onBlur: (e: ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.trim();
        if (MONEY_PATTERN.test(value)) setValue(name, fromPaise(toPaise(value)));
      },
    }),
  });
  const rupee = <RupeeIcon className="h-4 w-4" />;
  const calendar = <CalendarIcon className="h-4 w-4" />;
  const plane = <PlaneIcon className="h-4 w-4" />;
  const pin = <MapPinIcon className="h-4 w-4" />;
  const upper = "uppercase placeholder:normal-case";

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {savedId !== null && (
          <div role="status" className="rounded-lg border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
            Flight order #{savedId} saved.{" "}
            <Link href={`/flight-reservation/bookings/${savedId}`} className="font-semibold underline">
              View or print it
            </Link>
          </div>
        )}
        {(submitError || Object.keys(errors).length > 0) && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {submitError ?? "Please fix the fields highlighted in red below."}
          </div>
        )}

        <Section
          title="Flight Order Details"
          icon={<PlaneIcon className="h-6 w-6" />}
          action={<FlightTabs active={isEdit ? undefined : "Flight Order Form"} />}
        >
          <SubHeading icon={<CalendarIcon className="h-5 w-5" />}>Booking &amp; Journey</SubHeading>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-12">
            <FormField label="ID" htmlFor="orderId" required className="xl:col-span-2" icon={<HashIcon className="h-4 w-4" />}>
              <input
                id="orderId"
                readOnly
                tabIndex={-1}
                value={orderId ?? upcomingId}
                title={isEdit ? "Order ID" : "Assigned when the order is saved"}
                className={iconFieldClass(false, "bg-slate-100 font-mono font-semibold text-blue-800")}
              />
            </FormField>
            <FormField label="Order Date" htmlFor="orderDate" required className="xl:col-span-2" icon={calendar} error={errors.orderDate?.message}>
              <input id="orderDate" type="date" className={iconFieldClass(errors.orderDate)} {...register("orderDate")} />
            </FormField>
            <FormField label="Booking Date" htmlFor="bookingDate" required className="xl:col-span-2" icon={calendar} error={errors.bookingDate?.message}>
              <input id="bookingDate" type="date" className={iconFieldClass(errors.bookingDate)} {...register("bookingDate")} />
            </FormField>
            <FormField label="Airline" htmlFor="airline" required className="xl:col-span-3" icon={plane} error={errors.airline?.message}>
              <input id="airline" list="airline-list" maxLength={255} placeholder="Select or type airline" autoComplete="off" className={iconFieldClass(errors.airline)} {...register("airline")} />
              <datalist id="airline-list">
                {airlines.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </FormField>
            <FormField label="Source" htmlFor="source" className="xl:col-span-3" icon={<LayersIcon className="h-4 w-4" />} error={errors.source?.message}>
              <select id="source" className={iconFieldClass(errors.source)} {...register("source")}>
                <Options values={lookups.source} placeholder="Select source" />
              </select>
            </FormField>

            <FormField label="From" htmlFor="fromPlace" required className="xl:col-span-3" icon={pin} error={errors.fromPlace?.message}>
              <input id="fromPlace" maxLength={100} placeholder="Enter origin (e.g. BOM)" className={iconFieldClass(errors.fromPlace)} {...register("fromPlace")} />
            </FormField>
            <FormField label="To" htmlFor="toPlace" required className="xl:col-span-3" icon={pin} error={errors.toPlace?.message}>
              <input id="toPlace" maxLength={100} placeholder="Enter destination (e.g. DEL)" className={iconFieldClass(errors.toPlace)} {...register("toPlace")} />
            </FormField>
            <FormField label="Sector" htmlFor="sector" required className="xl:col-span-3" icon={<SwapIcon className="h-4 w-4" />}>
              <input id="sector" readOnly tabIndex={-1} value={sector} placeholder="From – To" className={iconFieldClass(false, "bg-slate-100")} />
            </FormField>
            <FormField label="Travel Date (Outward Journey)" htmlFor="travelDate" required className="xl:col-span-3" icon={calendar} error={errors.travelDate?.message}>
              <input id="travelDate" type="date" className={iconFieldClass(errors.travelDate)} {...register("travelDate")} />
            </FormField>

            <FormField label="Flight No." htmlFor="flightNo" required className="xl:col-span-3" icon={plane} error={errors.flightNo?.message}>
              <input id="flightNo" maxLength={255} placeholder="Enter flight number" className={iconFieldClass(errors.flightNo, upper)} {...register("flightNo")} />
            </FormField>
            <FormField label="Onward Flight No." htmlFor="onwardFlightNo" className="xl:col-span-3" icon={plane} error={errors.onwardFlightNo?.message}>
              <input id="onwardFlightNo" maxLength={255} placeholder="Enter onward flight no." className={iconFieldClass(errors.onwardFlightNo, upper)} {...register("onwardFlightNo")} />
            </FormField>
            <FormField label="Fare Type" htmlFor="fareType" required className="xl:col-span-3" icon={<TagIcon className="h-4 w-4" />} error={errors.fareType?.message}>
              <select id="fareType" className={iconFieldClass(errors.fareType)} {...register("fareType")}>
                <Options values={lookups.fareType} placeholder="Select fare type" />
              </select>
            </FormField>
            <div className="grid grid-cols-3 gap-3 sm:col-span-2 md:col-span-3 xl:col-span-3">
              {(
                [
                  ["adults", "Adults"],
                  ["child", "Child"],
                  ["infant", "Infant"],
                ] as const
              ).map(([name, label]) => (
                <FormField key={name} label={label} htmlFor={name} required>
                  <input
                    id={name}
                    type="number"
                    min={0}
                    max={MAX_FLIGHT_PASSENGERS}
                    className={fieldClass(errors[name], "text-right")}
                    {...register(name, { onChange: syncRows })}
                  />
                </FormField>
              ))}
              <div className="col-span-3 -mt-2">
                <FieldError message={errors.adults?.message ?? errors.child?.message ?? errors.infant?.message} />
              </div>
            </div>
          </div>

          <label className="mt-4 flex w-fit cursor-pointer items-center gap-2 text-sm font-bold text-label-blue">
            <input type="checkbox" className="h-4 w-4 accent-blue-700" {...register("hasReturn")} />
            Add return (inward) journey
          </label>
          {hasReturn && (
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <FormField label="Return Date" htmlFor="returnDate" error={errors.returnDate?.message}>
                <input id="returnDate" type="date" className={fieldClass(errors.returnDate)} {...register("returnDate")} />
              </FormField>
              <FormField label="Return Flight No." htmlFor="returnFlightNo">
                <input id="returnFlightNo" maxLength={255} className={fieldClass(false, "uppercase")} {...register("returnFlightNo")} />
              </FormField>
              <FormField label="Return From" htmlFor="returnFrom">
                <input id="returnFrom" maxLength={100} className={fieldClass(false)} {...register("returnFrom")} />
              </FormField>
              <FormField label="Return To" htmlFor="returnTo">
                <input id="returnTo" maxLength={100} className={fieldClass(false)} {...register("returnTo")} />
              </FormField>
              <FormField label="Return Source" htmlFor="returnSource" error={errors.returnSource?.message}>
                <select id="returnSource" className={fieldClass(errors.returnSource)} {...register("returnSource")}>
                  <Options values={lookups.source} placeholder="Select source" />
                </select>
              </FormField>
              <FormField label="Return Fare Type" htmlFor="returnFareType" error={errors.returnFareType?.message}>
                <select id="returnFareType" className={fieldClass(errors.returnFareType)} {...register("returnFareType")}>
                  <Options values={lookups.fareType} placeholder="Select fare type" />
                </select>
              </FormField>
            </div>
          )}
        </Section>

        <Section
          title="Passenger & Ticket Details"
          icon={<UsersIcon className="h-5 w-5" />}
          action={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowPicker(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-border-blue bg-white px-3 py-2 text-sm font-semibold text-label-blue hover:bg-blue-50"
              >
                <SearchIcon className="h-4 w-4" />
                Pax Details
              </button>
              <button
                type="button"
                onClick={addPassenger}
                disabled={fields.length >= MAX_FLIGHT_PASSENGERS}
                className="inline-flex items-center gap-2 rounded-lg border border-blue-700 bg-white px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
              >
                <PlusIcon className="h-4 w-4" />
                Add Passenger
              </button>
            </div>
          }
        >
          {notice && <p className="mb-3 text-sm text-amber-800">{notice}</p>}
          <FieldError message={errors.passengers?.root?.message ?? errors.passengers?.message} />
          <div className={`hidden gap-2 border-b border-border-blue/50 pb-2 text-xs font-bold text-label-blue xl:grid ${PASSENGER_COLUMNS}`}>
            <span>Pax</span>
            <span>Salutation</span>
            <span>Passenger Name<Star /></span>
            <span>DOB<Star /></span>
            <span>PNR No.<Star /></span>
            <span>Ticket No.<Star /></span>
            <span>Passport No.</span>
            <span className="text-center">Action</span>
          </div>
          {fields.map((field, i) => {
            const e = errors.passengers?.[i];
            return (
              <fieldset
                key={field.id}
                className={`mb-3 grid min-w-0 grid-cols-1 gap-2 rounded-lg border border-border-blue/60 p-3 sm:grid-cols-2 lg:grid-cols-3 xl:mb-0 xl:items-start xl:rounded-none xl:border-0 xl:border-b xl:border-border-blue/40 xl:px-0 xl:py-2 ${PASSENGER_COLUMNS}`}
              >
                <legend className="sr-only">Passenger {i + 1}</legend>
                <span className="self-center text-sm font-bold text-label-blue sm:col-span-2 lg:col-span-3 xl:col-span-1 xl:font-medium">
                  <span className="xl:hidden">Passenger </span>
                  {i + 1}
                </span>
                <Cell label="Salutation" error={e?.salutation?.message}>
                  <select aria-label={`Passenger ${i + 1} salutation`} className={fieldClass(e?.salutation)} {...register(`passengers.${i}.salutation`)}>
                    <Options values={lookups.salutation} placeholder="Select" />
                  </select>
                </Cell>
                <Cell label="Passenger Name *" error={e?.name?.message}>
                  <input aria-label={`Passenger ${i + 1} name`} maxLength={255} placeholder="Enter passenger name" className={fieldClass(e?.name, upper)} {...register(`passengers.${i}.name`)} />
                </Cell>
                <Cell label="DOB *" error={e?.dob?.message}>
                  <input aria-label={`Passenger ${i + 1} date of birth`} type="date" max={localToday()} className={fieldClass(e?.dob)} {...register(`passengers.${i}.dob`)} />
                </Cell>
                <Cell label="PNR No. *" error={e?.pnr?.message}>
                  <input aria-label={`Passenger ${i + 1} PNR`} maxLength={255} placeholder="Enter PNR no." className={fieldClass(e?.pnr, upper)} {...register(`passengers.${i}.pnr`)} />
                </Cell>
                <Cell label="Ticket No. *" error={e?.ticketNo?.message}>
                  <input aria-label={`Passenger ${i + 1} ticket number`} maxLength={255} placeholder="Enter ticket no." className={fieldClass(e?.ticketNo)} {...register(`passengers.${i}.ticketNo`)} />
                </Cell>
                <Cell label="Passport No." error={e?.passportNo?.message}>
                  <input aria-label={`Passenger ${i + 1} passport number`} maxLength={255} autoComplete="off" placeholder="Enter passport no." className={fieldClass(e?.passportNo, upper)} {...register(`passengers.${i}.passportNo`)} />
                </Cell>
                <button
                  type="button"
                  onClick={() => removePassenger(i)}
                  disabled={fields.length === 1}
                  aria-label={`Remove passenger ${i + 1}`}
                  className="flex h-[46px] items-center justify-center self-end rounded-lg text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-300 xl:self-start"
                >
                  <TrashIcon className="h-5 w-5" />
                </button>
              </fieldset>
            );
          })}
          <p className="mt-2 text-xs text-slate-500">
            {fields.length} of {MAX_FLIGHT_PASSENGERS} passengers
          </p>
        </Section>

        <Section title="Passport Information" icon={<PassportIcon className="h-5 w-5" />}>
          <datalist id="country-list">
            {countries.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <div className="space-y-4">
            {fields.map((field, i) => {
              const e = errors.passengers?.[i];
              const expiry = passengers?.[i]?.passportExpiryDate;
              return (
                <div key={field.id}>
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Passenger {i + 1}
                    {passengers?.[i]?.name && ` · ${passengers[i].name}`}
                  </p>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <FormField label="Passport Issue Date" htmlFor={`issue-${i}`} icon={calendar} error={e?.passportIssueDate?.message}>
                      <input id={`issue-${i}`} type="date" max={localToday()} className={iconFieldClass(e?.passportIssueDate)} {...register(`passengers.${i}.passportIssueDate`)} />
                    </FormField>
                    <FormField label="Passport Expiry Date" htmlFor={`expiry-${i}`} error={e?.passportExpiryDate?.message}>
                      <input id={`expiry-${i}`} type="date" className={fieldClass(e?.passportExpiryDate)} {...register(`passengers.${i}.passportExpiryDate`)} />
                      {expiry && travelDate && expiry < travelDate && (
                        <p className="mt-1 text-xs text-amber-800">This passport expires before the travel date.</p>
                      )}
                    </FormField>
                    <FormField label="Passport Issuing Country / State" htmlFor={`country-${i}`} icon={<GlobeIcon className="h-4 w-4" />} error={e?.passportCountry?.message}>
                      <input id={`country-${i}`} list="country-list" maxLength={255} placeholder="Select or type country / state" autoComplete="off" className={iconFieldClass(e?.passportCountry)} {...register(`passengers.${i}.passportCountry`)} />
                    </FormField>
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="Fare & Payment" icon={<CardIcon className="h-5 w-5" />}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <FormField label="Fare1" htmlFor="fare1" icon={rupee} error={errors.fare1?.message}>
              <input {...money("fare1")} />
            </FormField>
            <FormField label="Fare2" htmlFor="fare2" icon={rupee} error={errors.fare2?.message}>
              <input {...money("fare2")} />
            </FormField>
            <FormField label="Debit Amount" htmlFor="debitAmount" required icon={rupee} error={errors.debitAmount?.message}>
              <input {...money("debitAmount")} />
            </FormField>
            <FormField label="Credit Amount" htmlFor="creditAmount" required icon={rupee} error={errors.creditAmount?.message}>
              <input {...money("creditAmount")} />
            </FormField>
            <FormField label="Balance Amount" htmlFor="balanceAmount" required icon={rupee} error={errors.balanceAmount?.message}>
              <input {...money("balanceAmount")} />
            </FormField>
            <FormField label="Dr/Cr" htmlFor="drCr" required error={errors.drCr?.message}>
              <select id="drCr" className={fieldClass(errors.drCr)} {...register("drCr")}>
                <option value="">Select (Dr/Cr)</option>
                {DR_CR.map((v) => (
                  <option key={v} value={v}>
                    {DR_CR_LABELS[v]}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <FormField label="Advance" htmlFor="advance" icon={rupee} error={errors.advance?.message}>
              <input {...money("advance")} />
            </FormField>
            <FormField label="Payment Type" htmlFor="paymentType" icon={<CardIcon className="h-4 w-4" />} error={errors.paymentType?.message}>
              <select id="paymentType" className={iconFieldClass(errors.paymentType)} {...register("paymentType")}>
                <Options values={lookups.paymentType} placeholder="Select payment type" />
              </select>
            </FormField>
            <FormField label="Payment To" htmlFor="paymentTo" icon={<UserIcon className="h-4 w-4" />}>
              <input id="paymentTo" maxLength={255} placeholder="Enter payment to" className={iconFieldClass(false)} {...register("paymentTo")} />
            </FormField>
            <FormField label="Payment Date" htmlFor="paymentDate" icon={calendar} error={errors.paymentDate?.message}>
              <input id="paymentDate" type="date" className={iconFieldClass(errors.paymentDate)} {...register("paymentDate")} />
            </FormField>
            <FormField label="Paid Rs" htmlFor="paidRs" icon={rupee} error={errors.paidRs?.message}>
              <input {...money("paidRs")} />
            </FormField>
            <FormField label="Due Amount (Fare1 − Advance)" htmlFor="dueAmount" icon={rupee}>
              <input id="dueAmount" readOnly tabIndex={-1} value={computeDueAmount(fare1 ?? "", advance ?? "")} className={iconFieldClass(false, "bg-slate-100 text-right font-bold tabular-nums")} />
            </FormField>
            <FormField label="Bill No." htmlFor="billNo" icon={<DocumentIcon className="h-4 w-4" />}>
              <input id="billNo" maxLength={255} placeholder="Enter bill no." className={iconFieldClass(false)} {...register("billNo")} />
            </FormField>
            <FormField label="Clearance of Due" htmlFor="dueClearedOn" icon={calendar} error={errors.dueClearedOn?.message}>
              <input id="dueClearedOn" type="date" className={iconFieldClass(errors.dueClearedOn)} {...register("dueClearedOn")} />
            </FormField>
          </div>
        </Section>

        <Section title="Remarks" icon={<PencilIcon className="h-5 w-5" />}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {(
              [
                ["remarksJourney", "Remarks Journey", "Enter journey remarks"],
                ["remarksSource", "Remarks Source & Date", "Enter source remarks and date"],
                ["remarksPayment", "Remarks Payment", "Enter payment remarks"],
              ] as const
            ).map(([name, label, placeholder]) => (
              <FormField key={name} label={label} htmlFor={name} error={errors[name]?.message}>
                <textarea id={name} rows={3} maxLength={255} placeholder={placeholder} className={fieldClass(errors[name], "resize-y")} {...register(name)} />
              </FormField>
            ))}
          </div>
        </Section>

        <Section title="Party & Contact" icon={<UserIcon className="h-5 w-5" />}>
          <datalist id="party-list">
            {parties.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <FormField label="Party's Name" htmlFor="partyName">
              <input id="partyName" list="party-list" maxLength={255} className={fieldClass(false)} {...register("partyName")} />
            </FormField>
            <FormField label="Address" htmlFor="address">
              <input id="address" maxLength={255} className={fieldClass(false)} {...register("address")} />
            </FormField>
            <FormField label="Mobile No." htmlFor="mobile" error={errors.mobile?.message}>
              <input id="mobile" type="tel" className={fieldClass(errors.mobile)} {...register("mobile")} />
            </FormField>
            <FormField label="WhatsApp Number" htmlFor="whatsapp" error={errors.whatsapp?.message}>
              <input id="whatsapp" type="tel" className={fieldClass(errors.whatsapp)} {...register("whatsapp")} />
            </FormField>
          </div>
        </Section>

        <div className="flex flex-wrap justify-end gap-3">
          {isEdit ? (
            <Link href={`/flight-reservation/bookings/${orderId}`} className="rounded-md border border-blue-700 px-5 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50">
              Cancel
            </Link>
          ) : (
            <button type="button" onClick={resetForm} className="rounded-md border border-blue-700 px-5 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50">
              Reset
            </button>
          )}
          <button type="submit" disabled={isSubmitting} className="rounded-md bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-300">
            {isSubmitting ? "Saving…" : isEdit ? "Save Changes" : "Save Flight Order"}
          </button>
        </div>
      </form>

      {showPicker && <PaxPickerModal onPick={fillFromRecord} onClose={() => setShowPicker(false)} />}
    </>
  );
}

function Star() {
  return <span className="ml-0.5 text-red-600">*</span>;
}

/** A table cell that shows its own label when the table stacks on smaller screens. */
function Cell({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <span aria-hidden="true" className="mb-1 block text-xs font-bold text-label-blue xl:hidden">
        {label}
      </span>
      {children}
      <FieldError message={error} />
    </div>
  );
}
