"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { findPaxRecords, type PaxRecordItem } from "@/app/actions/flight";
import { inputClass } from "@/components/FormField";
import { formatFlightDate } from "@/lib/flight/constants";

/** Fills the order's passenger rows from a saved Pax Details record. */
export function PaxPickerModal({
  onPick,
  onClose,
}: {
  onPick: (record: PaxRecordItem) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [records, setRecords] = useState<PaxRecordItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const result = await findPaxRecords(query);
        if (!current) return;
        if (result.success) {
          setRecords(result.records);
          setError(null);
        } else setError(result.error);
      } catch {
        if (current) setError("We couldn't reach the server.");
      }
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pax-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="flex max-h-[80vh] w-full max-w-xl flex-col rounded-xl bg-white p-5 shadow-lg">
        <div className="mb-3 flex items-center justify-between">
          <h3 id="pax-picker-title" className="text-lg font-bold text-label-blue">
            Find in Pax Details
          </h3>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-slate-400 hover:bg-slate-100">
            ✕
          </button>
        </div>
        <input
          autoFocus
          aria-label="Search saved passengers"
          placeholder="Search by name or passport number"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          className={inputClass}
        />
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <ul className="mt-3 flex-1 space-y-2 overflow-y-auto">
          {records?.map((record) => (
            <li key={record.id} className="rounded-lg border border-border-blue/60 p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="font-bold text-label-blue">{record.name}</p>
                <button
                  type="button"
                  onClick={() => onPick(record)}
                  className="rounded-md bg-blue-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Use passengers
                </button>
              </div>
              <ul className="mt-1 text-sm text-slate-600">
                {record.members.map((m, i) => (
                  <li key={i}>
                    {m.name}
                    {m.dob && ` · ${formatFlightDate(m.dob)}`}
                    {m.passportNo && ` · ${m.passportNo}`}
                  </li>
                ))}
              </ul>
            </li>
          ))}
          {records?.length === 0 && <li className="py-4 text-center text-sm text-slate-500">No saved records found.</li>}
        </ul>
        <Link href="/flight-reservation/pax-details" className="mt-3 text-sm font-medium text-blue-700 hover:underline">
          Manage Pax Details records
        </Link>
      </div>
    </div>
  );
}
