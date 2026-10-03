"use client";

import { useState } from "react";
import { formatAmt } from "@/lib/fareCalculations";
import { inputWithIconClass, errorInputClass } from "@/components/FormField";
import { RupeeIcon, WalletIcon } from "@/components/icons";

/**
 * "Due Advance Payment" popup: shows the already-entered Advance as a
 * read-only "Previously Paid" amount, lets the user enter an optional
 * "New Due Amount", and derives "Total Advance Amount" from the two.
 * Kept standalone (not tied to the main booking form's react-hook-form
 * instance) so it can be reused anywhere an Advance field exists, e.g. My
 * Bookings.
 */
export function DueAdvanceModal({
  previouslyPaid,
  initialDueAmount,
  requireConfirmation = false,
  alreadyConfirmed = false,
  onCancel,
  onSave,
}: {
  previouslyPaid: number;
  initialDueAmount: string;
  requireConfirmation?: boolean;
  /** True when a due payment was already confirmed and saved; the popup is then read-only. */
  alreadyConfirmed?: boolean;
  onCancel: () => void;
  onSave: (dueAmount: string, paymentConfirmed: boolean) => void;
}) {
  const [dueAmountDraft, setDueAmountDraft] = useState(initialDueAmount);
  const [error, setError] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(alreadyConfirmed);
  const saveBlocked = requireConfirmation && !paymentConfirmed;
  const locked = alreadyConfirmed;

  const dueNumber = dueAmountDraft.trim() === "" ? 0 : Number(dueAmountDraft);
  const totalAdvance = previouslyPaid + (Number.isFinite(dueNumber) ? dueNumber : 0);

  const handleSave = () => {
    if (dueAmountDraft.trim() !== "") {
      const n = Number(dueAmountDraft);
      if (!Number.isFinite(n) || n < 0) {
        setError("Enter a valid non-negative amount.");
        return;
      }
    }
    onSave(dueAmountDraft, paymentConfirmed);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="due-advance-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
    >
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h3 id="due-advance-title" className="flex items-center gap-2 text-lg font-bold text-label-blue">
            <WalletIcon className="h-5 w-5 text-blue-700" />
            Due Advance Payment
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-label-blue">Previously Paid</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-icon-blue">
                <RupeeIcon className="h-4 w-4" />
              </span>
              <input
                type="text"
                readOnly
                tabIndex={-1}
                value={formatAmt(previouslyPaid)}
                className={`${inputWithIconClass} bg-slate-100 text-slate-600`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="dueAmountDraft" className="mb-1.5 block text-sm font-bold text-label-blue">
              Due Amount<span className="ml-0.5 text-red-600">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-icon-blue">
                <RupeeIcon className="h-4 w-4" />
              </span>
              <input
                id="dueAmountDraft"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={dueAmountDraft}
                readOnly={locked}
                disabled={locked}
                onChange={(e) => {
                  setDueAmountDraft(e.target.value);
                  setError(null);
                }}
                className={`${inputWithIconClass} ${error ? errorInputClass : ""}`}
              />
            </div>
            {error && (
              <p className="mt-1 text-sm text-red-600" role="alert">
                {error}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-indigo-800">Total Advance Amt</label>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2.5">
              <p className="text-lg font-bold text-indigo-700">{formatAmt(totalAdvance)}</p>
            </div>
          </div>
        </div>

        {requireConfirmation && (
          <label
            className={`mt-6 flex items-start gap-3 rounded-lg border border-blue-100 bg-blue-50/40 p-4 ${
              locked ? "" : "cursor-pointer"
            }`}
          >
            <input
              type="checkbox"
              checked={paymentConfirmed}
              disabled={locked}
              onChange={(e) => setPaymentConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-blue-700 disabled:cursor-not-allowed"
            />
            <span>
              <span className="block text-sm font-medium text-slate-800">
                {locked
                  ? "Payment received and confirmed."
                  : "I confirm that the above due amount has been paid and received at the booking counter."}
              </span>
              {!locked && <span className="mt-1 block text-xs text-slate-500">Please check this box to enable save.</span>}
            </span>
          </label>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-blue-700 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
          >
            {locked ? "Close" : "Cancel"}
          </button>
          {!locked && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saveBlocked}
              className="rounded-md bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-300"
            >
              Save
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
