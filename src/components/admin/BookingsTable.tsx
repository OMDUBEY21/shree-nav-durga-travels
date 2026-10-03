"use client";

import { Fragment, useMemo, useState } from "react";
import type { BookingListItem } from "@/lib/bookingMapper";
import { deleteBooking } from "@/app/actions/adminBookings";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { EditBookingModal } from "@/components/admin/EditBookingModal";
import {
  SearchIcon,
  RotateCcwIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  DocumentIcon,
  UsersIcon,
  TrainIcon,
  PencilIcon as SignatureIcon,
} from "@/components/icons";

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

export function BookingsTable({ bookings: initialBookings }: { bookings: BookingListItem[] }) {
  const [bookings, setBookings] = useState(initialBookings);
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingBooking, setEditingBooking] = useState<BookingListItem | null>(null);
  const [deletingBooking, setDeletingBooking] = useState<BookingListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const handleResetSearch = () => setQuery("");

  const handleDeleteConfirmed = async () => {
    if (!deletingBooking) return;
    setIsDeleting(true);
    setDeleteError(null);
    const result = await deleteBooking(deletingBooking.id);
    setIsDeleting(false);
    if (result.success) {
      setBookings((prev) => prev.filter((b) => b.id !== deletingBooking.id));
      if (expandedId === deletingBooking.id) setExpandedId(null);
      setDeletingBooking(null);
    } else {
      setDeleteError(result.error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <SearchIcon className="h-4 w-4" />
          </span>
          <input
            id="search"
            type="search"
            placeholder="Search by applicant name, mobile number, order no., or train no…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="block w-full rounded-md border border-slate-300 bg-white py-3 pl-10 pr-3 text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-300"
          >
            <SearchIcon className="h-4 w-4" />
            Search
          </button>
          <button
            type="button"
            onClick={handleResetSearch}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-blue-700 px-5 py-3 text-sm font-medium text-blue-700 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-200"
          >
            <RotateCcwIcon className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-blue-50">
            <tr>
              <Th>#</Th>
              <Th>Order No.</Th>
              <Th>Applicant</Th>
              <Th>Mobile No.</Th>
              <Th>Train No. &amp; Name</Th>
              <Th>Date of Journey</Th>
              <Th>From</Th>
              <Th>To</Th>
              <Th>Class</Th>
              <Th>Pax</Th>
              <Th>Advance</Th>
              <Th>Booking Date</Th>
              <th className="sm:sticky sm:right-0 whitespace-nowrap bg-blue-50 px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 shadow-[-4px_0_4px_-4px_rgba(0,0,0,0.15)]">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((b, index) => {
              const expanded = expandedId === b.id;
              return (
                <Fragment key={b.id}>
                  <tr className={`group ${index % 2 === 1 ? "bg-slate-50" : "bg-white"} hover:bg-blue-50`}>
                    <Td className="text-slate-500">{index + 1}</Td>
                    <Td className="font-mono font-medium text-blue-700">{b.orderNo}</Td>
                    <Td className="text-slate-900">{b.applicantName}</Td>
                    <Td className="text-slate-900">{b.applicantMobile}</Td>
                    <Td className="text-slate-900">{b.outTrainNoName}</Td>
                    <Td className="text-slate-900">{formatDate(b.outDateOfJourney)}</Td>
                    <Td className="text-slate-900">{b.outStationFrom}</Td>
                    <Td className="text-slate-900">{b.outStationTo}</Td>
                    <Td className="text-slate-900">{b.outClass}</Td>
                    <Td className="text-slate-900">{b.passengers.length}</Td>
                    <Td className="text-slate-900">{b.advance ? `₹${b.advance}` : "—"}</Td>
                    <Td className="text-slate-900">{formatDate(b.bookingDate)}</Td>
                    <td
                      className={`sm:sticky sm:right-0 whitespace-nowrap px-4 py-3.5 shadow-[-4px_0_4px_-4px_rgba(0,0,0,0.15)] ${
                        index % 2 === 1 ? "bg-slate-50" : "bg-white"
                      } group-hover:bg-blue-50`}
                    >
                      <div className="flex items-center gap-1">
                        <IconButton
                          label={expanded ? "Hide booking details" : "View booking details"}
                          onClick={() => setExpandedId(expanded ? null : b.id)}
                          className="text-blue-700 hover:bg-blue-50"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </IconButton>
                        <IconButton
                          label="Edit booking"
                          onClick={() => setEditingBooking(b)}
                          className="text-slate-600 hover:bg-slate-100"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </IconButton>
                        <IconButton
                          label="Delete booking"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingBooking(b);
                          }}
                          className="text-red-600 hover:bg-red-50"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                  {expanded && (
                    <tr>
                      <td colSpan={13} className="bg-blue-50 px-4 py-5 sm:px-6">
                        <BookingDetails booking={b} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={13} className="px-4 py-8 text-center text-slate-400">
                  No bookings match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editingBooking && (
        <EditBookingModal
          booking={editingBooking}
          onClose={() => setEditingBooking(null)}
          onSaved={(updated) => {
            setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
            setEditingBooking(null);
          }}
        />
      )}

      {deletingBooking && (
        <ConfirmDialog
          title="Delete this booking?"
          message={`Are you sure you want to permanently delete booking ${deletingBooking.orderNo}? ${
            deleteError ?? ""
          }`}
          confirmLabel="Delete"
          isBusy={isDeleting}
          onConfirm={handleDeleteConfirmed}
          onCancel={() => setDeletingBooking(null)}
        />
      )}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`rounded-md p-1.5 focus:outline-none focus:ring-2 focus:ring-blue-200 ${className ?? ""}`}
    >
      {children}
    </button>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="whitespace-nowrap px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <td className={`whitespace-nowrap px-4 py-3.5 ${className ?? ""}`}>{children}</td>
  );
}

function DetailCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-blue-100 bg-white">
      <div className="flex items-center gap-2 bg-blue-50 px-4 py-2.5">
        <span className="text-blue-700">{icon}</span>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2 py-0.5 text-sm">
      <dt className="w-40 shrink-0 text-slate-500">{label}</dt>
      <dd className="text-slate-500">:</dd>
      <dd className="text-slate-900">{value}</dd>
    </div>
  );
}

function BookingDetails({ booking: b }: { booking: BookingListItem }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <DetailCard title="Booking Details" icon={<DocumentIcon className="h-4 w-4" />}>
        <dl className="space-y-0.5">
          <Field label="Order No." value={b.orderNo} />
          <Field label="Booking Date" value={formatDate(b.bookingDate)} />
          <Field label="Advance" value={b.advance ? `₹${b.advance}` : "—"} />
          <Field label="Train No. & Name" value={b.outTrainNoName} />
          <Field label="Date of Journey" value={formatDate(b.outDateOfJourney)} />
          <Field label="Class" value={b.outClass} />
          <Field label="No. of Berth(s) / Seats" value={b.outBerths?.toString() ?? "—"} />
          <Field label="Station From" value={b.outStationFrom} />
          <Field label="To" value={b.outStationTo} />
          <Field label="Boarding At" value={b.outBoardingAt ?? "—"} />
          <Field label="Reservation Upto" value={b.outReservationUpto ?? "—"} />
        </dl>
      </DetailCard>

      <div className="space-y-4">
        <DetailCard title="Applicant Details" icon={<UsersIcon className="h-4 w-4" />}>
          <dl className="space-y-0.5">
            <Field label="Name" value={b.applicantName} />
            <Field label="Mobile No." value={b.applicantMobile} />
            <Field label="Full Address" value={b.applicantAddress} />
          </dl>
        </DetailCard>

        <DetailCard title="Onward Journey Details" icon={<TrainIcon className="h-4 w-4" />}>
          <dl className="space-y-0.5">
            <Field label="Train No. & Name" value={b.outTrainNoName} />
            <Field label="Date of Journey" value={formatDate(b.outDateOfJourney)} />
            <Field label="Class" value={b.outClass} />
            <Field label="Station From" value={b.outStationFrom} />
            <Field label="To" value={b.outStationTo} />
            <Field label="Boarding At" value={b.outBoardingAt ?? "—"} />
            <Field label="Reservation Upto" value={b.outReservationUpto ?? "—"} />
          </dl>
        </DetailCard>
      </div>

      <div className="space-y-4">
        <DetailCard title="Passenger Details" icon={<UsersIcon className="h-4 w-4" />}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="pb-2 pr-2">#</th>
                <th className="pb-2 pr-2">Name (Block Letters)</th>
                <th className="pb-2 pr-2">Gender</th>
                <th className="pb-2">Age</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {b.passengers.map((p, i) => (
                <tr key={p.id}>
                  <td className="py-1.5 pr-2 text-slate-500">{i + 1}</td>
                  <td className="py-1.5 pr-2 font-medium text-slate-900">{p.name}</td>
                  <td className="py-1.5 pr-2 text-slate-900">{p.gender}</td>
                  <td className="py-1.5 text-slate-900">{p.age}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DetailCard>

        {b.hasReturn && b.retTrainNoName && (
          <DetailCard title="Return Journey Details" icon={<TrainIcon className="h-4 w-4" />}>
            <dl className="space-y-0.5">
              <Field label="Train No. & Name" value={b.retTrainNoName} />
              <Field label="Date of Journey" value={b.retDateOfJourney ? formatDate(b.retDateOfJourney) : "—"} />
              <Field label="Class" value={b.retClass ?? "—"} />
              <Field label="Station From" value={b.retStationFrom ?? "—"} />
              <Field label="To" value={b.retStationTo ?? "—"} />
              <Field label="Boarding At" value={b.retBoardingAt ?? "—"} />
            </dl>
          </DetailCard>
        )}

        <DetailCard title="Signature Details" icon={<SignatureIcon className="h-4 w-4" />}>
          <dl className="space-y-0.5">
            <Field label="Signed by" value={b.consentName} />
            <Field label="Date" value={formatDateTime(b.submittedAt)} />
          </dl>
        </DetailCard>
      </div>
    </div>
  );
}
