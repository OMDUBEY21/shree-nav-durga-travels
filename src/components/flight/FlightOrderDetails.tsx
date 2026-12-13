import { DR_CR_LABELS, formatFlightDate } from "@/lib/flight/constants";
import { computeDueAmount, formatInr } from "@/lib/flight/money";
import type { FlightOrderInput } from "@/lib/flight/validation";

type Item = [label: string, value: string];

function Block({ title, items }: { title: string; items: Item[] }) {
  return (
    <section className="rounded-xl border border-border-blue/70 bg-white p-4 shadow-sm print:break-inside-avoid print:p-3 print:shadow-none">
      <h2 className="mb-3 print:mb-2 text-base font-bold text-label-blue">{title}</h2>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4 print:grid-cols-4 print:gap-y-1">
        {items.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-medium text-slate-500">{label}</dt>
            <dd className="break-words text-sm font-semibold text-slate-800">{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const date = (value: string) => (value ? formatFlightDate(value) : "");

/** Everything saved on one order, read only. Also the printed copy. */
export function FlightOrderDetails({ id, sector, order: o }: { id: number; sector: string; order: FlightOrderInput }) {
  return (
    <div className="space-y-4 print:space-y-2">
      <Block
        title="Booking & Journey"
        items={[
          ["ID", String(id)],
          ["Order Date", date(o.orderDate)],
          ["Booking Date", date(o.bookingDate)],
          ["Airline", o.airline],
          ["Source", o.source],
          ["From", o.fromPlace],
          ["To", o.toPlace],
          ["Sector", sector],
          ["Travel Date (Outward Journey)", date(o.travelDate)],
          ["Flight No.", o.flightNo],
          ["Onward Flight No.", o.onwardFlightNo],
          ["Fare Type", o.fareType],
          ["Adults", String(o.adults)],
          ["Child", String(o.child)],
          ["Infant", String(o.infant)],
        ]}
      />
      {o.hasReturn && (
        <Block
          title="Return (Inward) Journey"
          items={[
            ["Return Date", date(o.returnDate)],
            ["Return Flight No.", o.returnFlightNo],
            ["Return From", o.returnFrom],
            ["Return To", o.returnTo],
            ["Return Source", o.returnSource],
            ["Return Fare Type", o.returnFareType],
          ]}
        />
      )}

      <section className="rounded-xl border border-border-blue/70 bg-white p-4 shadow-sm print:break-inside-avoid print:p-3 print:shadow-none">
        <h2 className="mb-3 print:mb-2 text-base font-bold text-label-blue">Passengers, Tickets &amp; Passports</h2>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full text-left text-sm print:text-xs">
            <thead className="text-xs text-label-blue">
              <tr className="border-b border-border-blue">
                {["Pax", "Name", "DOB", "PNR", "Ticket No.", "Passport No.", "Issued", "Expires", "Country / State"].map((h) => (
                  <th key={h} scope="col" className="py-2 pr-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {o.passengers.map((p, i) => (
                <tr key={i}>
                  {[
                    String(i + 1),
                    [p.salutation, p.name].filter(Boolean).join(" "),
                    date(p.dob),
                    p.pnr,
                    p.ticketNo,
                    p.passportNo,
                    date(p.passportIssueDate),
                    date(p.passportExpiryDate),
                    p.passportCountry,
                  ].map((value, column) => (
                    <td key={column} className="py-2 pr-3 align-top">
                      {value || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Block
        title="Fare & Payment"
        items={[
          ["Fare1", formatInr(o.fare1)],
          ["Fare2", formatInr(o.fare2)],
          ["Debit Amount", formatInr(o.debitAmount)],
          ["Credit Amount", formatInr(o.creditAmount)],
          ["Balance Amount", formatInr(o.balanceAmount)],
          ["Dr/Cr", DR_CR_LABELS[o.drCr]],
          ["Advance", formatInr(o.advance)],
          ["Due Amount (Fare1 − Advance)", formatInr(computeDueAmount(o.fare1, o.advance))],
          ["Payment Type", o.paymentType],
          ["Payment To", o.paymentTo],
          ["Payment Date", date(o.paymentDate)],
          ["Paid Rs", formatInr(o.paidRs)],
          ["Bill No.", o.billNo],
          ["Clearance of Due", date(o.dueClearedOn)],
        ]}
      />
      <Block
        title="Remarks"
        items={[
          ["Remarks Journey", o.remarksJourney],
          ["Remarks Source & Date", o.remarksSource],
          ["Remarks Payment", o.remarksPayment],
        ]}
      />
      <Block
        title="Party & Contact"
        items={[
          ["Party's Name", o.partyName],
          ["Address", o.address],
          ["Mobile No.", o.mobile],
          ["WhatsApp Number", o.whatsapp],
        ]}
      />
    </div>
  );
}
