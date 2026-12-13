"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteFlightOrder } from "@/app/actions/flight";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { PencilIcon, PrinterIcon, TrashIcon } from "@/components/icons";

/** Edit, print and delete for the read-only order page. */
export function FlightOrderActions({ id, autoPrint }: { id: number; autoPrint: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!autoPrint) return;
    const timer = setTimeout(() => window.print(), 300);
    return () => clearTimeout(timer);
  }, [autoPrint]);

  const remove = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      const result = await deleteFlightOrder(id);
      if (result.success) {
        router.push("/flight-reservation/bookings");
        router.refresh();
        return;
      }
      setError(result.error);
    } catch {
      setError("We couldn't reach the server.");
    }
    setIsDeleting(false);
    setConfirming(false);
  };

  const button =
    "inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400";

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <Link href={`/flight-reservation/bookings/${id}/edit`} className={`${button} border-blue-700 bg-blue-700 text-white hover:bg-blue-800`}>
        <PencilIcon className="h-4 w-4" />
        Edit
      </Link>
      <button type="button" onClick={() => window.print()} className={`${button} border-border-blue bg-white text-label-blue hover:bg-blue-50`}>
        <PrinterIcon className="h-4 w-4" />
        Print
      </button>
      <button type="button" onClick={() => setConfirming(true)} className={`${button} border-red-300 bg-white text-red-600 hover:bg-red-50`}>
        <TrashIcon className="h-4 w-4" />
        Delete
      </button>
      {confirming && (
        <ConfirmDialog
          title={`Delete flight order #${id}?`}
          message="The order and its passengers will be permanently removed."
          confirmLabel="Delete"
          isBusy={isDeleting}
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
