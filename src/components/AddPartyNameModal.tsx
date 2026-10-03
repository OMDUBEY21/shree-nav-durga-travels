"use client";

import { useState } from "react";
import { addPartyMaster, type PartyMasterItem } from "@/app/actions/partyMaster";
import { inputClass } from "@/components/FormField";
import { UserIcon } from "@/components/icons";

export function AddPartyNameModal({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: (party: PartyMasterItem) => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleAdd = async () => {
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Party name is required.");
      return;
    }
    setIsSaving(true);
    try {
      const result = await addPartyMaster(trimmed);
      if (result.success) {
        setSuccess(`Party name "${result.party.partyName}" added successfully.`);
        onAdded(result.party);
        setName("");
      } else {
        setError(result.error);
      }
    } catch {
      setError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-party-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
    >
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="add-party-title" className="text-lg font-bold text-label-blue">
            Add Party Name
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        {success && (
          <div role="status" className="mb-4 rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
            {success}
          </div>
        )}

        <label htmlFor="new-party-name" className="mb-1.5 block text-sm font-bold text-label-blue">
          Enter party name<span className="ml-0.5 text-red-600">*</span>
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-icon-blue">
            <UserIcon className="h-4 w-4" />
          </span>
          <input
            id="new-party-name"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="Enter party name"
            className={`${inputClass} pl-10`}
          />
        </div>
        {error && (
          <p role="alert" className="mt-1.5 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-blue-700 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAdd}
            disabled={isSaving}
            className="rounded-md bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {isSaving ? "Adding…" : "Add"}
          </button>
        </div>
      </div>
    </div>
  );
}
