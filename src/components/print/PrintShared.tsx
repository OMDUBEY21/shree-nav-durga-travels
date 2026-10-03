import { TrainIcon } from "@/components/icons";

export function displayDate(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function displayText(value: unknown): string {
  if (value === undefined || value === null || value === "") return "—";
  return String(value);
}

export function genderLabel(g: string | undefined): string {
  return g === "M" ? "Male" : g === "F" ? "Female" : g === "T" ? "Trans" : "—";
}

export function birthOptLabel(v: string | undefined): string {
  return v === "YES" ? "Yes" : v === "NO" ? "No" : "-";
}

export function PrintHeader({
  orderNo,
  orderDate,
  title,
  dateLabel = "Order Date",
  orderNoFirst = false,
}: {
  orderNo: string;
  orderDate: string;
  title: string;
  dateLabel?: string;
  orderNoFirst?: boolean;
}) {
  const orderNoLine = (
    <p>
      Order No.: <span className="font-semibold text-slate-900">#{displayText(orderNo)}</span>
    </p>
  );
  const dateLine = (
    <p>
      {dateLabel}: <span className="font-semibold text-slate-900">{displayDate(orderDate)}</span>
    </p>
  );
  return (
    <header className="mb-4 flex items-start justify-between border-b border-blue-200 pb-3">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-900 text-white">
          <TrainIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xl font-bold text-blue-900">Shree Nav Durga Travels</p>
          <p className="text-sm text-slate-600">{title}</p>
        </div>
      </div>
      <div className="text-right text-xs text-slate-600">
        {orderNoFirst ? (
          <>
            {orderNoLine}
            {dateLine}
          </>
        ) : (
          <>
            {dateLine}
            {orderNoLine}
          </>
        )}
      </div>
    </header>
  );
}

export function PrintSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-4 break-inside-avoid overflow-hidden rounded-md border border-blue-200">
      <div className="flex items-center gap-2 bg-blue-50 px-3 py-2">
        <span className="text-blue-800">{icon}</span>
        <h3 className="text-sm font-bold text-blue-900">{title}</h3>
      </div>
      <div className="p-3">{children}</div>
    </section>
  );
}

export function PrintGrid({ rows }: { rows: [string, string][][] }) {
  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div key={i} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {row.map(([label, value]) => (
            <div key={label}>
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <p className="text-sm text-slate-900">{value}</p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export type PrintPassenger = {
  name?: string;
  gender?: string;
  age?: unknown;
  isChild?: boolean;
  birthOpt?: string;
  choice?: string;
  otherDetails?: string;
};

export function PassengerTable({ passengers }: { passengers: PrintPassenger[] }) {
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="bg-blue-50">
          {[
            "Sr. No.",
            "Passenger Name",
            "Gender",
            "Age",
            "Child",
            "Birth Opt",
            "Choice If Any",
            "Other Details",
          ].map((h) => (
            <th
              key={h}
              className="border border-blue-200 px-2 py-1.5 text-left text-xs font-bold uppercase text-blue-900"
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {passengers.map((p, i) => (
          <tr key={i}>
            <td className="border border-blue-100 px-2 py-1.5">{i + 1}</td>
            <td className="border border-blue-100 px-2 py-1.5">{displayText(p.name)}</td>
            <td className="border border-blue-100 px-2 py-1.5">{genderLabel(p.gender)}</td>
            <td className="border border-blue-100 px-2 py-1.5">{displayText(p.age)}</td>
            <td className="border border-blue-100 px-2 py-1.5">{p.isChild ? "Yes" : "No"}</td>
            <td className="border border-blue-100 px-2 py-1.5">{birthOptLabel(p.birthOpt)}</td>
            <td className="border border-blue-100 px-2 py-1.5">{displayText(p.choice)}</td>
            <td className="border border-blue-100 px-2 py-1.5">
              {p.choice === "Others" ? displayText(p.otherDetails) : "-"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PrintFooter() {
  return (
    <footer className="mt-6 border-t border-slate-200 pt-3 text-xs text-slate-600">
      <div className="grid grid-cols-3 items-start gap-4">
        <div>
          <p className="font-bold text-slate-900">TURBHE</p>
          <p>Office No. 2772, K.K.R. Road, Opp. Turbhe Railway Station,</p>
          <p>Thane-Belapur Road, Turbhe Store, Mob.: 9987565591</p>
        </div>
        <p className="text-center text-sm font-medium text-slate-500">आपकी यात्रा मंगलमय हो</p>
        <div className="text-right">
          <p className="font-bold text-slate-900">KALAMBOLI</p>
          <p>Office No. 3, Building Type-F1, Near Post Office &amp; Neha Hotel,</p>
          <p>Sector - 4EB, Kalamboli, Ph. 022-27421014</p>
        </div>
      </div>
    </footer>
  );
}
