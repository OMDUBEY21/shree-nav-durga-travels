"use client";

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { ChevronDownIcon, TrainIcon } from "@/components/icons";
import { RESERVATION_NAV, type ReservationNavKey } from "@/components/nav/reservationNav";

export function TrainReservationMenu({ active }: { active?: ReservationNavKey }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  // Item to focus once the menu has rendered (set when it is opened with the arrow keys).
  const pendingFocus = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    if (pendingFocus.current !== null) {
      itemRefs.current[pendingFocus.current]?.focus();
      pendingFocus.current = null;
    }
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && open) {
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }

    const count = RESERVATION_NAV.length;
    const current = itemRefs.current.indexOf(document.activeElement as HTMLAnchorElement);
    let next: number;
    if (e.key === "ArrowDown") next = (current + 1) % count;
    else if (e.key === "ArrowUp") next = current <= 0 ? count - 1 : current - 1;
    else if (e.key === "Home" && open) next = 0;
    else if (e.key === "End" && open) next = count - 1;
    else return;

    e.preventDefault();
    if (open) {
      itemRefs.current[next]?.focus();
    } else {
      pendingFocus.current = next;
      setOpen(true);
    }
  };

  // Tabbing out of the menu closes it.
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown} onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="train-reservation-menu"
        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-4 ${
          active
            ? "border-blue-400 bg-blue-600/30 shadow-[0_0_12px_rgba(96,165,250,0.45)]"
            : "border-white/20 hover:bg-white/10"
        }`}
      >
        <TrainIcon className="h-5 w-5" />
        Train Reservation
        <ChevronDownIcon className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          id="train-reservation-menu"
          className="animate-expand-in absolute left-0 top-full z-40 mt-2 w-64 space-y-1 rounded-xl border border-border-blue/60 bg-white p-1.5 shadow-lg"
        >
          {RESERVATION_NAV.map(({ label, href, Icon }, index) => {
            const isActive = label === active;
            return (
              <li key={href}>
                <Link
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => {
                    setOpen(false);
                    // The list page is already showing: don't reload it (that would clear a half-filled form).
                    if (isActive && window.location.pathname === href) e.preventDefault();
                  }}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    isActive ? "bg-blue-50 text-blue-700" : "text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
