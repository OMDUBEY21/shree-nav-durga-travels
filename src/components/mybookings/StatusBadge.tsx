import type { BookingStatusValue } from "@/lib/validation";
import { BOOKING_STATUS_LABELS } from "@/lib/validation";
import { ClockIcon, CheckCircleIcon, XCircleIcon, HourglassIcon } from "@/components/icons";

const STATUS_STYLES: Record<BookingStatusValue, string> = {
  PENDING_APPROVAL: "bg-amber-50 text-amber-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  CONFIRMED: "bg-green-50 text-green-700",
  CANCELLED: "bg-red-50 text-red-700",
  WAITING_LIST: "bg-orange-50 text-orange-700",
};

const STATUS_ICONS: Record<BookingStatusValue, React.ReactNode> = {
  PENDING_APPROVAL: <ClockIcon className="h-3.5 w-3.5" />,
  IN_PROGRESS: <ClockIcon className="h-3.5 w-3.5" />,
  CONFIRMED: <CheckCircleIcon className="h-3.5 w-3.5" />,
  CANCELLED: <XCircleIcon className="h-3.5 w-3.5" />,
  WAITING_LIST: <HourglassIcon className="h-3.5 w-3.5" />,
};

export function StatusBadge({ status }: { status: BookingStatusValue }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {STATUS_ICONS[status]}
      {BOOKING_STATUS_LABELS[status]}
    </span>
  );
}
