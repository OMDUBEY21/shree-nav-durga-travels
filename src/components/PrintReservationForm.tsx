import type { BookingFormInput } from "@/lib/validation";
import { resolveClass } from "@/lib/bookingData";
import { TrainIcon, UsersIcon, UserIcon } from "@/components/icons";
import {
  displayDate,
  displayText,
  PrintHeader,
  PrintSection,
  PrintGrid,
  PassengerTable,
} from "@/components/print/PrintShared";

/**
 * Print-only rendering of the Reservation Form. Reads a snapshot of the live
 * form state (passed in as `data`) and displays it as static document text.
 * Deliberately excludes B. Date, Advance, Fare Details and Authorization —
 * those belong only to the Order Form print output.
 */
export function PrintReservationForm({
  data,
  orderDate,
}: {
  data: BookingFormInput;
  orderDate: string;
}) {
  const hasReturn = !!data.hasReturn && !!data.retTrainNoName;

  return (
    <div className="print-area mx-auto max-w-[210mm] bg-white p-8 text-slate-900">
      <PrintHeader
        orderNo={data.orderNo}
        orderDate={orderDate}
        title="Railway Ticket Booking - Reservation Form"
        dateLabel="Date"
        orderNoFirst
      />

      <PrintSection title="Journey Details" icon={<TrainIcon className="h-4 w-4" />}>
        <PrintGrid
          rows={[
            [
              ["Order No.", displayText(data.orderNo)],
              ["Payment Mode", displayText(data.paymentMode)],
              ["Party Name", displayText(data.partyName)],
            ],
            [
              ["Train No. & Name", displayText(data.outTrainNoName)],
              ["Date of Journey", displayDate(data.outDateOfJourney)],
              ["Issue Date", displayDate(data.outIssueDate)],
              ["No. of Berth(s) / Seats", displayText(data.outBerths)],
            ],
            [
              ["Class", displayText(resolveClass(data.outClass, data.outClassOther))],
              ["Station From", displayText(data.outStationFrom)],
              ["To", displayText(data.outStationTo)],
            ],
            [
              ["Boarding At", displayText(data.outBoardingAt)],
              ["Reservation Upto", displayText(data.outReservationUpto)],
              ["Type of Booking", displayText(data.bookingType)],
            ],
            [["Journey Remarks", displayText(data.journeyRequirements)]],
          ]}
        />
      </PrintSection>

      <PrintSection title="Passenger Details" icon={<UsersIcon className="h-4 w-4" />}>
        <PassengerTable passengers={data.passengers ?? []} />
      </PrintSection>

      <PrintSection
        title="Onward / Return Journey Details"
        icon={<TrainIcon className="h-4 w-4" />}
      >
        {hasReturn ? (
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
        ) : (
          <p className="text-sm text-slate-500">No return journey selected.</p>
        )}
      </PrintSection>

      <PrintSection title="Applicant Details" icon={<UserIcon className="h-4 w-4" />}>
        <PrintGrid
          rows={[
            [
              ["Applicant Name", displayText(data.applicantName)],
              ["Full Address", displayText(data.applicantAddress)],
            ],
            [
              ["Tel. No. / Mobile No.", displayText(data.applicantMobile)],
              ["Date", displayDate(orderDate)],
              ["Signature of the Applicant", displayText(data.consentName)],
            ],
          ]}
        />
      </PrintSection>
    </div>
  );
}
