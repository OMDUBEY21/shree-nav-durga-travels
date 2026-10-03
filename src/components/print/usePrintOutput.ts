import { useEffect, useState } from "react";
import type { BookingFormInput } from "@/lib/validation";

export type PrintMode = "order" | "reservation" | null;

/**
 * Owns the state and side effects needed to print a snapshot of the live
 * booking form as either the Order Form or the Reservation Form. Kept
 * separate from BookingForm.tsx so the print-trigger plumbing (window.print,
 * afterprint cleanup) stays out of the main form component.
 */
export function usePrintOutput() {
  const [printMode, setPrintMode] = useState<PrintMode>(null);
  const [printData, setPrintData] = useState<BookingFormInput | null>(null);

  useEffect(() => {
    if (!printMode) return;
    const raf = requestAnimationFrame(() => window.print());
    return () => cancelAnimationFrame(raf);
  }, [printMode]);

  useEffect(() => {
    const handleAfterPrint = () => setPrintMode(null);
    window.addEventListener("afterprint", handleAfterPrint);
    return () => window.removeEventListener("afterprint", handleAfterPrint);
  }, []);

  const triggerPrint = (mode: "order" | "reservation", data: BookingFormInput) => {
    setPrintData(data);
    setPrintMode(mode);
  };

  return { printMode, printData, triggerPrint };
}
