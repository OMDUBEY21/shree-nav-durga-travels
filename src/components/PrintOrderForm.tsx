import type { BookingFormInput } from "@/lib/validation";
import { computeFareTotals, formatAmt } from "@/lib/fareCalculations";
import { resolveClass } from "@/lib/bookingData";
import { UsersIcon, CalculatorIcon, UserIcon, ShieldCheckIcon, TrainIcon } from "@/components/icons";
import {
  displayDate,
  displayText,
  PrintHeader,
  PrintSection,
  PrintGrid,
  PassengerTable,
  PrintFooter,
} from "@/components/print/PrintShared";

/**
 * Print-only rendering of the Order Form. Reads a snapshot of the live form
 * state (passed in as `data`) and displays it as static document text —
 * it never re-derives or recalculates anything the form itself owns.
 */
export function PrintOrderForm({ data, orderDate }: { data: BookingFormInput; orderDate: string }) {
  const hasReturn = !!data.hasReturn && !!data.retTrainNoName;
  const totals = computeFareTotals({
    passengers: data.passengers,
    farePerAdultPax: data.farePerAdultPax,
    farePerChildPax: data.farePerChildPax,
    serviceChargePerPax: data.serviceChargePerPax,
  });

  return (
    <div className="print-area mx-auto max-w-[210mm] bg-white p-8 text-slate-900">
      <PrintHeader
        orderNo={data.orderNo}
        orderDate={orderDate}
        title="Railway Ticket Booking - Order Form"
      />

      <PrintSection title="Journey Details" icon={<TrainIcon className="h-4 w-4" />}>
        <PrintGrid
          rows={[
            [
              ["Order No.", displayText(data.orderNo)],
              ["Booking Date", displayDate(data.bookingDate)],
              [
                "Advance",
                data.advance !== undefined && data.advance !== ""
                  ? formatAmt(Number(data.advance))
                  : "—",
              ],
              ["Payment Mode", displayText(data.paymentMode)],
              ["Party Name", displayText(data.partyName)],
            ],
            [
              ["Train No. & Name", displayText(data.outTrainNoName)],
              ["Station From", displayText(data.outStationFrom)],
              ["To", displayText(data.outStationTo)],
              ["Date of Journey", displayDate(data.outDateOfJourney)],
              ["Issue Date", displayDate(data.outIssueDate)],
            ],
            [
              ["No. of Berth(s) / Seats", displayText(data.outBerths)],
              ["Class", displayText(resolveClass(data.outClass, data.outClassOther))],
              ["Boarding At", displayText(data.outBoardingAt)],
              ["Reservation Upto", displayText(data.outReservationUpto)],
            ],
            [
              ["Type of Booking", displayText(data.bookingType)],
              ["Journey Remarks", displayText(data.journeyRequirements)],
            ],
          ]}
        />
      </PrintSection>

      <PrintSection title="Passenger Details" icon={<UsersIcon className="h-4 w-4" />}>
        <PassengerTable passengers={data.passengers ?? []} />
      </PrintSection>

      {hasReturn && (
        <PrintSection
          title="Onward / Return Journey Details"
          icon={<TrainIcon className="h-4 w-4" />}
        >
          <PrintGrid
            rows={[
              [
                ["Train No. & Name", displayText(data.retTrainNoName)],
                ["Date of Journey", displayDate(data.retDateOfJourney)],
                ["Issue Date", displayDate(data.retIssueDate)],
                ["Class", displayText(resolveClass(data.retClass ?? "", data.retClassOther))],
              ],
              [
                ["Station From", displayText(data.retStationFrom)],
                ["To", displayText(data.retStationTo)],
                ["Boarding At", displayText(data.retBoardingAt)],
              ],
            ]}
          />
        </PrintSection>
      )}

      <PrintSection title="Fare Details" icon={<CalculatorIcon className="h-4 w-4" />}>
        <div className="grid grid-cols-4 gap-3">
          <FareBox
            title="Adult Fare"
            rows={[
              ["Fare per adult pax", formatAmt(Number(data.farePerAdultPax) || 0)],
              ["No. of adult Paxs", String(totals.adultCount)],
              ["Fairs (Adult)", formatAmt(totals.fairsAdult)],
            ]}
          />
          <FareBox
            title="Child Fare"
            rows={[
              ["Fare per child pax", formatAmt(Number(data.farePerChildPax) || 0)],
              ["No. of child Paxs", String(totals.childCount)],
              ["Fares (Child)", formatAmt(totals.faresChild)],
            ]}
          />
          <FareBox
            title="Service Charge"
            rows={[
              ["Service charge per pax", formatAmt(Number(data.serviceChargePerPax) || 0)],
              ["Total Service Charge", formatAmt(totals.calculativeAmt)],
            ]}
          />
          <div className="rounded-md border border-indigo-200 bg-indigo-50 p-3">
            <p className="text-xs font-bold uppercase text-indigo-900">Total</p>
            <p className="mt-2 text-xs text-indigo-800">Total tentative Amt to be paid</p>
            <p className="mt-1 text-lg font-bold text-indigo-900">
              {formatAmt(totals.totalTentativeAmt)}
            </p>
          </div>
        </div>
      </PrintSection>

      <section className="mb-4 break-inside-avoid rounded-md border border-green-200 bg-green-50 p-4">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-green-900">
          <ShieldCheckIcon className="h-4 w-4" />
          Authorization
        </h3>
        <ol className="list-decimal space-y-1 pl-4 text-xs text-green-900">
          <li>I authorize Shree Nav Durga Travels to book / cancel tickets and sign on my behalf.</li>
          <li>I agree to pay the extra Investment/Service/Delivery charge of the ticket.</li>
          <li>
            I assure that I will pay the service charge and cancellation charge, if I do not
            collect the ticket within 3 days of booking.
          </li>
        </ol>
      </section>

      <PrintSection title="Applicant Details" icon={<UserIcon className="h-4 w-4" />}>
        <PrintGrid
          rows={[
            [
              ["Tel. No. / Mobile No.", displayText(data.applicantMobile)],
              ["Date", displayDate(data.bookingDate)],
              ["Signature of the Applicant", displayText(data.consentName)],
            ],
          ]}
        />
      </PrintSection>

      <PrintFooter />
    </div>
  );
}

function FareBox({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-md border border-blue-200 bg-blue-50/40 p-3">
      <p className="mb-2 text-xs font-bold uppercase text-blue-900">{title}</p>
      <div className="space-y-1.5">
        {rows.map(([label, value]) => (
          <div key={label}>
            <p className="text-[11px] text-slate-500">{label}</p>
            <p className="text-sm font-semibold text-slate-900">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
