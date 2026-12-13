"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteFlightOrder } from "@/app/actions/flight";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { inputClass } from "@/components/FormField";
import { EyeIcon, PencilIcon, PrinterIcon, RotateCcwIcon, TrashIcon } from "@/components/icons";
import { DR_CR_LABELS, formatFlightDate } from "@/lib/flight/constants";
import { formatInr, fromPaise, toPaise } from "@/lib/flight/money";
import type { FlightListItem } from "@/lib/flight/data";

type View = "bookings" | "ledger";
type SortKey = "id" | "airline" | "bookingDate" | "travelDate" | "sector";

const PAGE_SIZE = 20;
const EMPTY_FILTERS = { orderId: "", query: "", airline: "", sector: "", bookingDate: "", travelDate: "" };

type Passenger = FlightListItem["passengers"][number];

function matchesPassenger(p: Passenger, q: string) {
  return [p.name, p.pnr, p.ticketNo].some((v) => v.toLowerCase().includes(q));
}

/** Quotes a CSV cell, and stops spreadsheet apps from running it as a formula. */
function csvCell(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCsv(name: string, rows: (string | number)[][]) {
  const blob = new Blob(["﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function FlightBookingsView({ orders: initialOrders, view }: { orders: FlightListItem[]; view: View }) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState<{ key: SortKey; ascending: boolean }>({ key: "id", ascending: false });
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<FlightListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = (key: keyof typeof EMPTY_FILTERS, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const airlines = useMemo(() => [...new Set(orders.map((o) => o.airline))].sort(), [orders]);
  const sectors = useMemo(() => [...new Set(orders.map((o) => o.sector))].sort(), [orders]);

  const q = filters.query.trim().toLowerCase();
  const filtered = useMemo(() => {
    const rows = orders.filter(
      (o) =>
        (!filters.orderId || String(o.id) === filters.orderId) &&
        (!q || o.passengers.some((p) => matchesPassenger(p, q))) &&
        (!filters.airline || o.airline === filters.airline) &&
        (!filters.sector || o.sector === filters.sector) &&
        (!filters.bookingDate || o.bookingDate === filters.bookingDate) &&
        (!filters.travelDate || o.travelDate === filters.travelDate)
    );
    const direction = sort.ascending ? 1 : -1;
    return rows.sort((a, b) =>
      sort.key === "id" ? (a.id - b.id) * direction : a[sort.key].localeCompare(b[sort.key]) * direction || b.id - a.id
    );
  }, [orders, q, filters, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  /** In the ledger, a text search narrows each order to the passengers that match. */
  const ledgerPassengers = (o: FlightListItem) => {
    const matched = q ? o.passengers.filter((p) => matchesPassenger(p, q)) : [];
    return matched.length ? matched : o.passengers;
  };

  // Amounts belong to the order, so each order is counted once, however many passengers it has.
  const total = (key: "debitAmount" | "creditAmount" | "balanceAmount") =>
    formatInr(fromPaise(filtered.reduce((sum, o) => sum + toPaise(o[key]), 0)));

  const exportCsv = () => {
    if (view === "ledger") {
      downloadCsv("flight-ledger.csv", [
        ["Order ID", "Airline", "Booking Date", "Travel Date", "Flight No", "Sector", "PNR", "Ticket No", "Name", "Debit Amount", "Credit Amount", "Balance Amount", "Dr/Cr"],
        // Amounts appear on an order's first line only, so column totals stay correct.
        ...filtered.flatMap((o) =>
          ledgerPassengers(o).map((p, i) => [
            o.id, o.airline, o.bookingDate, o.travelDate, o.flightNo, o.sector, p.pnr, p.ticketNo, p.name,
            ...(i === 0 ? [o.debitAmount, o.creditAmount, o.balanceAmount, DR_CR_LABELS[o.drCr]] : ["", "", "", ""]),
          ])
        ),
      ]);
    } else {
      downloadCsv("flight-bookings.csv", [
        ["Order ID", "Airline", "Booking Date", "Travel Date", "Flight No", "Sector", "PNR", "Passenger Name", "Ticket Number", "Fare1", "Advance", "Paid Rs", "Due Amount", "Status"],
        ...filtered.map((o) => [
          o.id, o.airline, o.bookingDate, o.travelDate, o.flightNo, o.sector,
          o.passengers.map((p) => p.pnr).join("; "), o.passengers.map((p) => p.name).join("; "), o.passengers.map((p) => p.ticketNo).join("; "),
          o.fare1, o.advance, o.paidRs, o.due, o.status,
        ]),
      ]);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    try {
      const result = await deleteFlightOrder(deleteTarget.id);
      if (result.success) {
        setOrders((all) => all.filter((o) => o.id !== result.id));
        router.refresh();
      } else setError(result.error);
    } catch {
      setError("We couldn't reach the server.");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const sortHeader = (key: SortKey, label: string) => (
    <th scope="col" className={TH} aria-sort={sort.key === key ? (sort.ascending ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        onClick={() => setSort((s) => ({ key, ascending: s.key === key ? !s.ascending : true }))}
        className="inline-flex items-center gap-1 font-bold hover:underline"
      >
        {label}
        <span aria-hidden="true">{sort.key === key ? (sort.ascending ? "▲" : "▼") : "↕"}</span>
      </button>
    </th>
  );
  const th = (label: string, right = false) => (
    <th scope="col" className={`${TH} ${right ? "text-right" : ""}`}>
      {label}
    </th>
  );

  const actions = (o: FlightListItem) => (
    <div className="flex gap-1">
      <ActionLink href={`/flight-reservation/bookings/${o.id}`} label={`View order ${o.id}`}>
        <EyeIcon className="h-4 w-4" />
      </ActionLink>
      <ActionLink href={`/flight-reservation/bookings/${o.id}/edit`} label={`Edit order ${o.id}`}>
        <PencilIcon className="h-4 w-4" />
      </ActionLink>
      <ActionLink href={`/flight-reservation/bookings/${o.id}?print=1`} label={`Print order ${o.id}`}>
        <PrinterIcon className="h-4 w-4" />
      </ActionLink>
      <button
        type="button"
        onClick={() => setDeleteTarget(o)}
        aria-label={`Delete order ${o.id}`}
        title={`Delete order ${o.id}`}
        className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
      >
        <TrashIcon className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-xs font-bold text-label-blue">
          Order ID
          <input
            value={filters.orderId}
            inputMode="numeric"
            onChange={(e) => change("orderId", e.target.value.replace(/\D/g, ""))}
            placeholder="Order ID"
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className="block text-xs font-bold text-label-blue">
          Search
          <input
            value={filters.query}
            onChange={(e) => change("query", e.target.value)}
            placeholder="Passenger, PNR or ticket no."
            className={`${inputClass} mt-1`}
          />
        </label>
        <FilterSelect label="Airline" value={filters.airline} options={airlines} onChange={(v) => change("airline", v)} />
        <FilterSelect label="Sector" value={filters.sector} options={sectors} onChange={(v) => change("sector", v)} />
        <label className="block text-xs font-bold text-label-blue">
          Booking Date
          <input type="date" value={filters.bookingDate} onChange={(e) => change("bookingDate", e.target.value)} className={`${inputClass} mt-1`} />
        </label>
        <label className="block text-xs font-bold text-label-blue">
          Travel Date
          <input type="date" value={filters.travelDate} onChange={(e) => change("travelDate", e.target.value)} className={`${inputClass} mt-1`} />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600" role="status">
          {filtered.length} {filtered.length === 1 ? "order" : "orders"}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }} className={SMALL_BUTTON}>
            <RotateCcwIcon className="h-4 w-4" />
            Clear filters
          </button>
          <button type="button" onClick={exportCsv} disabled={filtered.length === 0} className={SMALL_BUTTON}>
            Export CSV
          </button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <div className="overflow-x-auto rounded-lg border border-border-blue/60">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className="bg-card-header text-label-blue">
            <tr>
              {sortHeader("id", "Order ID")}
              {sortHeader("airline", "Airline")}
              {sortHeader("bookingDate", "Booking Date")}
              {sortHeader("travelDate", "Travel Date")}
              {th("Flight No.")}
              {sortHeader("sector", "Sector")}
              {th("PNR")}
              {view === "ledger" ? (
                <>
                  {th("Ticket No.")}
                  {th("Name")}
                  {th("Debit Amount", true)}
                  {th("Credit Amount", true)}
                  {th("Balance Amount", true)}
                  {th("Dr/Cr")}
                </>
              ) : (
                <>
                  {th("Passenger Name")}
                  {th("Ticket No.")}
                  {th("Total (Fare1)", true)}
                  {th("Advance", true)}
                  {th("Paid Rs", true)}
                  {th("Due", true)}
                  {th("Status")}
                  {th("Actions")}
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visible.length === 0 && (
              <tr>
                <td colSpan={15} className="px-3 py-10 text-center text-slate-500">
                  No flight orders found.
                </td>
              </tr>
            )}
            {view === "bookings" &&
              visible.map((o) => {
                const [first, ...others] = o.passengers;
                const more = others.length ? ` +${others.length}` : "";
                return (
                  <tr key={o.id}>
                    <td className={TD}>#{o.id}</td>
                    <td className={TD}>{o.airline}</td>
                    <td className={TD}>{formatFlightDate(o.bookingDate)}</td>
                    <td className={TD}>{formatFlightDate(o.travelDate)}</td>
                    <td className={TD}>{o.flightNo}</td>
                    <td className={TD}>{o.sector}</td>
                    <td className={TD}>{[...new Set(o.passengers.map((p) => p.pnr))].join(", ")}</td>
                    <td className={TD} title={o.passengers.map((p) => p.name).join(", ")}>{first?.name}{more}</td>
                    <td className={TD} title={o.passengers.map((p) => p.ticketNo).join(", ")}>{first?.ticketNo}{more}</td>
                    <td className={AMOUNT}>{formatInr(o.fare1)}</td>
                    <td className={AMOUNT}>{formatInr(o.advance)}</td>
                    <td className={AMOUNT}>{formatInr(o.paidRs)}</td>
                    <td className={`${AMOUNT} font-bold`}>{formatInr(o.due)}</td>
                    <td className={TD}>{o.status}</td>
                    <td className={TD}>{actions(o)}</td>
                  </tr>
                );
              })}
            {view === "ledger" &&
              visible.map((o) => {
                const rows = ledgerPassengers(o);
                return rows.map((p, i) => (
                  <tr key={`${o.id}-${p.position}`}>
                    <td className={TD}>
                      <Link href={`/flight-reservation/bookings/${o.id}`} className="font-medium text-blue-700 hover:underline">
                        #{o.id}
                      </Link>
                      <span className="text-slate-500"> / {p.position}</span>
                    </td>
                    <td className={TD}>{o.airline}</td>
                    <td className={TD}>{formatFlightDate(o.bookingDate)}</td>
                    <td className={TD}>{formatFlightDate(o.travelDate)}</td>
                    <td className={TD}>{o.flightNo}</td>
                    <td className={TD}>{o.sector}</td>
                    <td className={TD}>{p.pnr}</td>
                    <td className={TD}>{p.ticketNo}</td>
                    <td className={TD}>{p.name}</td>
                    {i === 0 && (
                      <>
                        <td rowSpan={rows.length} className={AMOUNT}>{formatInr(o.debitAmount)}</td>
                        <td rowSpan={rows.length} className={AMOUNT}>{formatInr(o.creditAmount)}</td>
                        <td rowSpan={rows.length} className={AMOUNT}>{formatInr(o.balanceAmount)}</td>
                        <td rowSpan={rows.length} className={TD}>{DR_CR_LABELS[o.drCr]}</td>
                      </>
                    )}
                  </tr>
                ));
              })}
          </tbody>
          {view === "ledger" && filtered.length > 0 && (
            <tfoot className="bg-card-header font-bold text-label-blue">
              <tr>
                <td colSpan={9} className="px-3 py-2 text-right">Totals for {filtered.length} {filtered.length === 1 ? "order" : "orders"}</td>
                <td className={AMOUNT}>{total("debitAmount")}</td>
                <td className={AMOUNT}>{total("creditAmount")}</td>
                <td className={AMOUNT}>{total("balanceAmount")}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {pageCount > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm">
          <button type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1} className={SMALL_BUTTON}>
            Previous
          </button>
          <span className="text-slate-600">Page {currentPage} of {pageCount}</span>
          <button type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage === pageCount} className={SMALL_BUTTON}>
            Next
          </button>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete flight order #${deleteTarget.id}?`}
          message="The order and its passengers will be permanently removed."
          confirmLabel="Delete"
          isBusy={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

const TH = "whitespace-nowrap px-3 py-2.5 text-xs font-bold";
const TD = "px-3 py-2 align-top text-slate-700";
const AMOUNT = "whitespace-nowrap px-3 py-2 text-right align-top tabular-nums text-slate-700";
const SMALL_BUTTON =
  "inline-flex items-center gap-2 rounded-md border border-border-blue bg-white px-3 py-1.5 text-sm font-semibold text-label-blue hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-400";

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-xs font-bold text-label-blue">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} mt-1`}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

function ActionLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link href={href} aria-label={label} title={label} className="rounded-md p-1.5 text-blue-700 hover:bg-blue-50">
      {children}
    </Link>
  );
}
