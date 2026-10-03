"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { BookingListItem } from "@/lib/bookingMapper";
import { BOOKING_STATUSES, BOOKING_STATUS_LABELS, type BookingStatusValue } from "@/lib/validation";
import { formatAmt } from "@/lib/fareCalculations";
import { deleteMyBooking } from "@/app/actions/myBookings";
import type { PartyMasterItem } from "@/app/actions/partyMaster";
import { StatusBadge } from "@/components/mybookings/StatusBadge";
import { BookingDetailView } from "@/components/mybookings/BookingDetailView";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { SearchIcon, RotateCcwIcon, EyeIcon, PencilIcon, TrashIcon } from "@/components/icons";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatLongDate(yyyyMmDd: string): string {
  return new Date(`${yyyyMmDd}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

/** Ascending by Order No.: numeric when both are numbers, otherwise text. */
function compareOrderNo(a: BookingListItem, b: BookingListItem): number {
  const na = Number(a.orderNo);
  const nb = Number(b.orderNo);
  if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
  return a.orderNo.localeCompare(b.orderNo);
}

const inputClass =
  "block w-full rounded-md border border-border-blue bg-white px-3 py-2.5 text-sm text-input-value shadow-sm placeholder:text-placeholder-blue focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100";

export function MyBookingsTable({
  bookings: initialBookings,
  parties,
}: {
  bookings: BookingListItem[];
  parties: PartyMasterItem[];
}) {
  const [bookings, setBookings] = useState(initialBookings);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatusValue | "All">("All");
  const [deleteTarget, setDeleteTarget] = useState<BookingListItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Search applies automatically once 2+ characters are typed, after a short pause.
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = query.trim();
      setAppliedQuery(trimmed.length >= 2 ? trimmed : "");
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const filtered = useMemo(() => {
    const q = appliedQuery.toLowerCase();
    return bookings.filter((b) => {
      if (q) {
        const haystack = [b.orderNo, b.outTrainNoName, ...b.passengers.map((p) => p.name)]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (statusFilter !== "All" && b.status !== statusFilter) return false;
      return true;
    });
  }, [bookings, appliedQuery, statusFilter]);

  const groups = useMemo(() => {
    const byDate = new Map<string, BookingListItem[]>();
    for (const b of filtered) {
      const key = b.bookingDate.slice(0, 10);
      byDate.set(key, [...(byDate.get(key) ?? []), b]);
    }
    return [...byDate.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, items]) => ({ date, items: [...items].sort(compareOrderNo) }));
  }, [filtered]);

  const handleReset = () => {
    setQuery("");
    setAppliedQuery("");
    setStatusFilter("All");
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const result = await deleteMyBooking(deleteTarget.id);
      if (result.success) {
        const newNumbers = new Map(result.renumbered.map((r) => [r.id, r.orderNo]));
        setBookings((prev) =>
          prev
            .filter((b) => b.id !== deleteTarget.id)
            .map((b) => (newNumbers.has(b.id) ? { ...b, orderNo: newNumbers.get(b.id) ?? b.orderNo } : b))
        );
        if (expandedId && (expandedId === deleteTarget.id || newNumbers.has(expandedId))) setExpandedId(null);
        setDeleteTarget(null);
      } else {
        setDeleteError(result.error);
      }
    } catch {
      setDeleteError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border-blue/70 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] lg:items-end">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-icon-blue">
              <SearchIcon className="h-4 w-4" />
            </span>
            <input
              type="search"
              placeholder="Search by Order No., Train No., Name…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={`${inputClass} pl-10`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as BookingStatusValue | "All")}
            className={inputClass}
            aria-label="Status"
          >
            <option value="All">All Bookings</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {BOOKING_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-blue-700 px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-50"
          >
            <RotateCcwIcon className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border-blue/70 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-card-header">
            <tr>
              <Th>#</Th>
              <Th>Order No.</Th>
              <Th>B. Date</Th>
              <Th>Train No. &amp; Name</Th>
              <Th>Journey Date</Th>
              <Th>From</Th>
              <Th>To</Th>
              <Th>No. of Seats</Th>
              <Th>Advance</Th>
              <Th>Total Advance</Th>
              <Th>Status</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {groups.map(({ date, items }) => (
              <Fragment key={date}>
                <tr className="bg-blue-50/70">
                  <td colSpan={12} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-label-blue">{formatLongDate(date)}</span>
                      <span className="rounded-full bg-white px-3 py-0.5 text-xs font-semibold text-blue-700">
                        {items.length} {items.length === 1 ? "Order" : "Orders"}
                      </span>
                    </div>
                  </td>
                </tr>
                {items.map((b, index) => {
              const advance = Number(b.advance ?? 0);
              const totalAdvance = advance + Number(b.dueAmount ?? 0);
              const canDelete = b.status === "PENDING_APPROVAL" || b.status === "IN_PROGRESS";
              const expanded = expandedId === b.id;
              return (
                <Fragment key={b.id}>
                <tr className={`${index % 2 === 1 ? "bg-slate-50" : "bg-white"} hover:bg-blue-50`}>
                  <Td className="text-slate-500">{index + 1}</Td>
                  <Td className="font-mono font-medium text-blue-700">{b.orderNo}</Td>
                  <Td className="text-slate-900">{formatDate(b.bookingDate)}</Td>
                  <Td className="text-slate-900">{b.outTrainNoName}</Td>
                  <Td className="text-slate-900">{formatDate(b.outDateOfJourney)}</Td>
                  <Td className="text-slate-900">{b.outStationFrom}</Td>
                  <Td className="text-slate-900">{b.outStationTo}</Td>
                  <Td className="text-slate-900">{b.passengers.length}</Td>
                  <Td className="text-slate-900">{formatAmt(advance)}</Td>
                  <Td className="font-semibold text-indigo-700">{formatAmt(totalAdvance)}</Td>
                  <Td>
                    <StatusBadge status={b.status} />
                  </Td>
                  <Td>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/my-bookings/${b.id}?mode=view`}
                        aria-label={`View booking ${b.orderNo}`}
                        title="View"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-blue-200 text-blue-700 hover:bg-blue-50"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : b.id)}
                        aria-expanded={expanded}
                        aria-label={`Edit booking ${b.orderNo}`}
                        title={expanded ? "Collapse" : "Edit"}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-blue-700 hover:bg-blue-50 ${
                          expanded ? "border-blue-700 bg-blue-50" : "border-blue-200"
                        }`}
                      >
                        <PencilIcon className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={!canDelete}
                        onClick={() => setDeleteTarget(b)}
                        aria-label={`Delete booking ${b.orderNo}`}
                        title={canDelete ? "Delete" : "Finalized bookings can't be deleted"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </Td>
                </tr>
                {expanded && (
                  <tr>
                    <td colSpan={12} className="bg-slate-50 px-4 py-4 sm:px-6">
                      <div className="animate-expand-in">
                        <BookingDetailView
                          booking={b}
                          parties={parties}
                          forceReadOnly={false}
                          onUpdated={(updated) => setBookings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))}
                          onCollapse={() => setExpandedId(null)}
                        />
                      </div>
                    </td>
                  </tr>
                )}
                </Fragment>
              );
                })}
              </Fragment>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                  No bookings match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete booking?"
          message={`This will permanently delete Order No. ${deleteTarget.orderNo}. This action cannot be undone.`}
          confirmLabel="Delete"
          isBusy={isDeleting}
          onCancel={() => {
            setDeleteTarget(null);
            setDeleteError(null);
          }}
          onConfirm={handleDelete}
        />
      )}
      {deleteError && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {deleteError}
        </div>
      )}
    </div>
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
  return <td className={`whitespace-nowrap px-4 py-3.5 ${className ?? ""}`}>{children}</td>;
}
