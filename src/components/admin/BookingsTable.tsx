"use client";

import { Fragment, useMemo, useState } from "react";

export type BookingListItem = {
  id: string;
  orderNo: string;
  bookingDate: string;
  advance: string | null;

  outTrainNoName: string;
  outDateOfJourney: string;
  outClass: string;
  outBerths: number | null;
  outStationFrom: string;
  outStationTo: string;
  outBoardingAt: string | null;
  outReservationUpto: string | null;

  hasReturn: boolean;
  retTrainNoName: string | null;
  retDateOfJourney: string | null;
  retClass: string | null;
  retStationFrom: string | null;
  retStationTo: string | null;
  retBoardingAt: string | null;

  applicantName: string;
  applicantAddress: string;
  applicantMobile: string;

  consentName: string;
  submittedAt: string;

  passengers: { id: string; name: string; age: number; gender: string }[];
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BookingsTable({ bookings }: { bookings: BookingListItem[] }) {
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter((b) =>
      [b.applicantName, b.applicantMobile, b.orderNo, b.outTrainNoName]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [bookings, query]);

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="search" className="sr-only">
          Search bookings
        </label>
        <input
          id="search"
          type="search"
          placeholder="Search by applicant name, mobile, order no., or train no…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="block w-full max-w-xl rounded-md border border-slate-300 bg-white px-3 py-2 shadow-sm placeholder:text-slate-400 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-200"
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <Th>Order No.</Th>
              <Th>Applicant</Th>
              <Th>Mobile</Th>
              <Th>Train No. &amp; Name</Th>
              <Th>Date of Journey</Th>
              <Th>Class</Th>
              <Th>Pax</Th>
              <Th>Booking Date</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((b) => {
              const expanded = expandedId === b.id;
              return (
                <Fragment key={b.id}>
                  <tr
                    onClick={() => setExpandedId(expanded ? null : b.id)}
                    className="cursor-pointer hover:bg-orange-50 focus-within:bg-orange-50"
                    tabIndex={0}
                    aria-expanded={expanded}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setExpandedId(expanded ? null : b.id);
                      }
                    }}
                  >
                    <Td className="font-mono font-medium text-orange-700">{b.orderNo}</Td>
                    <Td>{b.applicantName}</Td>
                    <Td>{b.applicantMobile}</Td>
                    <Td>{b.outTrainNoName}</Td>
                    <Td>{formatDate(b.outDateOfJourney)}</Td>
                    <Td>{b.outClass}</Td>
                    <Td>{b.passengers.length}</Td>
                    <Td>{formatDate(b.bookingDate)}</Td>
                  </tr>
                  {expanded && (
                    <tr>
                      <td colSpan={8} className="bg-slate-50 px-4 py-4">
                        <BookingDetails booking={b} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                  No bookings match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 whitespace-nowrap ${className ?? ""}`}>{children}</td>;
}

function BookingDetails({ booking: b }: { booking: BookingListItem }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Applicant
        </h3>
        <dl className="space-y-1 text-sm">
          <Field label="Name" value={b.applicantName} />
          <Field label="Mobile" value={b.applicantMobile} />
          <Field label="Address" value={b.applicantAddress} />
          <Field label="Advance" value={b.advance ? `₹${b.advance}` : "—"} />
        </dl>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Outward Journey
        </h3>
        <dl className="space-y-1 text-sm">
          <Field label="Train" value={b.outTrainNoName} />
          <Field label="Route" value={`${b.outStationFrom} → ${b.outStationTo}`} />
          <Field label="Date" value={formatDate(b.outDateOfJourney)} />
          <Field label="Class" value={b.outClass} />
          <Field label="Berths/Seats" value={b.outBerths?.toString() ?? "—"} />
          <Field label="Boarding At" value={b.outBoardingAt ?? "—"} />
          <Field label="Reservation Upto" value={b.outReservationUpto ?? "—"} />
        </dl>

        {b.hasReturn && (
          <>
            <h3 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Return Journey
            </h3>
            <dl className="space-y-1 text-sm">
              <Field label="Train" value={b.retTrainNoName ?? "—"} />
              <Field
                label="Route"
                value={`${b.retStationFrom ?? "—"} → ${b.retStationTo ?? "—"}`}
              />
              <Field
                label="Date"
                value={b.retDateOfJourney ? formatDate(b.retDateOfJourney) : "—"}
              />
              <Field label="Class" value={b.retClass ?? "—"} />
              <Field label="Boarding At" value={b.retBoardingAt ?? "—"} />
            </dl>
          </>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Passengers
        </h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th className="pb-1 pr-2">Name</th>
              <th className="pb-1 pr-2">Age</th>
              <th className="pb-1">Gender</th>
            </tr>
          </thead>
          <tbody>
            {b.passengers.map((p) => (
              <tr key={p.id}>
                <td className="pr-2 py-0.5">{p.name}</td>
                <td className="pr-2 py-0.5">{p.age}</td>
                <td className="py-0.5">{p.gender}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Signature
        </h3>
        <dl className="space-y-1 text-sm">
          <Field label="Signed by" value={b.consentName} />
          <Field label="Submitted" value={formatDateTime(b.submittedAt)} />
        </dl>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="w-32 shrink-0 text-slate-500">{label}</dt>
      <dd className="text-slate-800">{value}</dd>
    </div>
  );
}
