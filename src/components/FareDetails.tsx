import type { FieldValues, Path, UseFormRegister } from "react-hook-form";
import { formatAmt } from "@/lib/fareCalculations";
import { Section, inputWithIconClass } from "@/components/FormField";
import { RupeeIcon, UsersIcon, UserIcon, GearIcon, CalculatorIcon, InfoIcon } from "@/components/icons";

type FareFields = {
  farePerAdultPax?: unknown;
  farePerChildPax?: unknown;
  serviceChargePerPax?: unknown;
};

/**
 * The Fare Details card: Adult Fare / Child Fare / Service Charge / Total.
 * Reads only the pre-computed totals (via computeFareTotals in fareCalculations.ts)
 * and the react-hook-form `register` — it never derives or recalculates anything.
 * Generic over the host form's field values so both the Order Form
 * (BookingFormInput) and My Bookings (MyBookingsJourneyInput) can reuse it as-is.
 */
export function FareDetails<TFieldValues extends FieldValues & FareFields>({
  register,
  adultCount,
  childCount,
  fairsAdult,
  faresChild,
  calculativeAmt,
  totalTentativeAmt,
  disabled,
  headerAction,
}: {
  register: UseFormRegister<TFieldValues>;
  adultCount: number;
  childCount: number;
  fairsAdult: number;
  faresChild: number;
  calculativeAmt: number;
  totalTentativeAmt: number;
  /** Locks the three editable rate inputs (used by My Bookings once a booking is finalized). */
  disabled?: boolean;
  headerAction?: React.ReactNode;
}) {
  return (
    <Section title="Fare Details" icon={<CalculatorIcon className="h-5 w-5" />} action={headerAction}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <FareGroup
          title="Adult Fare"
          icon={<UsersIcon className="h-4 w-4" />}
          colorClass="border-blue-200 bg-blue-50/50"
          titleColorClass="text-blue-800"
        >
          <FareInputField
            label="Fare per adult pax"
            htmlFor="farePerAdultPax"
            icon={<RupeeIcon className="h-4 w-4" />}
            registration={register("farePerAdultPax" as Path<TFieldValues>)}
            disabled={disabled}
          />
          <FareReadOnlyField
            label="No. of adult Paxs"
            icon={<UsersIcon className="h-4 w-4" />}
            value={adultCount}
          />
          <FareReadOnlyField
            label="Fairs (Adult)"
            icon={<RupeeIcon className="h-4 w-4" />}
            value={formatAmt(fairsAdult)}
            tooltip="Fare per adult pax × No. of adult Paxs"
          />
        </FareGroup>

        <FareGroup
          title="Child Fare"
          icon={<UserIcon className="h-4 w-4" />}
          colorClass="border-amber-200 bg-amber-50/50"
          titleColorClass="text-amber-800"
        >
          <FareInputField
            label="Fare per child pax"
            htmlFor="farePerChildPax"
            icon={<RupeeIcon className="h-4 w-4" />}
            registration={register("farePerChildPax" as Path<TFieldValues>)}
            disabled={disabled}
          />
          <FareReadOnlyField
            label="No. of child Paxs"
            icon={<UsersIcon className="h-4 w-4" />}
            value={childCount}
          />
          <FareReadOnlyField
            label="Fares (Child)"
            icon={<RupeeIcon className="h-4 w-4" />}
            value={formatAmt(faresChild)}
            tooltip="Fare per child pax × No. of child Paxs"
          />
        </FareGroup>

        <FareGroup
          title="Service Charge"
          icon={<GearIcon className="h-4 w-4" />}
          colorClass="border-emerald-200 bg-emerald-50/50"
          titleColorClass="text-emerald-800"
        >
          <FareInputField
            label="Service charge per pax"
            htmlFor="serviceChargePerPax"
            icon={<RupeeIcon className="h-4 w-4" />}
            registration={register("serviceChargePerPax" as Path<TFieldValues>)}
            disabled={disabled}
          />
          <FareReadOnlyField
            label="Total Service Charge"
            icon={<RupeeIcon className="h-4 w-4" />}
            value={formatAmt(calculativeAmt)}
            tooltip="(No. of adult Paxs + No. of child Paxs) × Service charge per pax"
          />
        </FareGroup>

        <FareGroup
          title="Total"
          icon={<CalculatorIcon className="h-4 w-4" />}
          colorClass="border-indigo-200 bg-indigo-50/60"
          titleColorClass="text-indigo-800"
          fullWidthContent
        >
          <div className="w-full rounded-lg border border-indigo-200 bg-white px-4 py-3">
            <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-indigo-800">
              Total tentative Amt to be paid
              <span title="Fairs (Adult) + Fares (Child) + Total Service Charge">
                <InfoIcon className="h-3.5 w-3.5 shrink-0 normal-case text-indigo-500" />
              </span>
            </p>
            <p className="mt-1 text-2xl font-bold text-indigo-700">
              {formatAmt(totalTentativeAmt)}
            </p>
          </div>
        </FareGroup>
      </div>
    </Section>
  );
}

function FareGroup({
  title,
  icon,
  colorClass,
  titleColorClass,
  fullWidthContent,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  colorClass: string;
  titleColorClass: string;
  fullWidthContent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex-1 rounded-xl border p-4 ${colorClass}`}>
      <div className={`mb-3 flex items-center gap-2 text-sm font-bold ${titleColorClass}`}>
        {icon}
        {title}
      </div>
      <div className={fullWidthContent ? "" : "flex flex-wrap gap-3"}>{children}</div>
    </div>
  );
}

function FareInputField({
  label,
  htmlFor,
  icon,
  registration,
  disabled,
}: {
  label: string;
  htmlFor: string;
  icon: React.ReactNode;
  registration: ReturnType<UseFormRegister<FieldValues>>;
  disabled?: boolean;
}) {
  return (
    <div className="w-28">
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-bold text-label-blue">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-icon-blue">
          {icon}
        </span>
        <input
          id={htmlFor}
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          disabled={disabled}
          className={inputWithIconClass}
          {...registration}
        />
      </div>
    </div>
  );
}

function FareReadOnlyField({
  label,
  icon,
  value,
  tooltip,
}: {
  label: string;
  icon: React.ReactNode;
  value: string | number;
  tooltip?: string;
}) {
  return (
    <div className="w-28">
      <label className="mb-1.5 flex items-center gap-1 text-sm font-bold text-label-blue">
        {label}
        {tooltip && (
          <span title={tooltip}>
            <InfoIcon className="h-3.5 w-3.5 shrink-0 text-icon-blue" />
          </span>
        )}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-icon-blue">
          {icon}
        </span>
        <input
          type="text"
          readOnly
          tabIndex={-1}
          value={value}
          className={`${inputWithIconClass} bg-slate-100 text-slate-600`}
        />
      </div>
    </div>
  );
}
