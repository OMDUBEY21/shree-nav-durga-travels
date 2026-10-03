import { MapPinIcon } from "@/components/icons";

const offices = [
  {
    name: "Turbhe",
    lines: [
      "Office No. 2772, K.K.R. Road, Opp. Turbhe Railway Station,",
      "Thane-Belapur Road, Turbhe Store, Mob.: 9987565591",
    ],
  },
  {
    name: "Kalamboli",
    lines: [
      "Office No. 3, Building Type-F1, Near Post Office & Neha Hotel,",
      "Sector - 4EB, Kalamboli, Ph. 022-27421014",
    ],
  },
];

const footerLinks = ["Travel Safe", "Travel Smart", "Travel With Us"];

function OfficeBlock({ office, align }: { office: (typeof offices)[number]; align: "left" | "right" }) {
  return (
    <div className={`flex gap-2.5 ${align === "right" ? "lg:justify-end lg:text-right" : ""}`}>
      {align === "left" && <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />}
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-slate-900">{office.name}</p>
        <p className="text-xs leading-snug text-slate-500">
          {office.lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
      </div>
      {align === "right" && <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />}
    </div>
  );
}

export function OfficeFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-3">
          <OfficeBlock office={offices[0]} align="left" />

          <div className="flex items-center justify-center gap-3 text-slate-400">
            <span className="h-px w-8 bg-slate-300" aria-hidden="true" />
            <p className="whitespace-nowrap text-xs font-medium text-slate-500">
              आपकी यात्रा मंगलमय हो
            </p>
            <span className="h-px w-8 bg-slate-300" aria-hidden="true" />
          </div>

          <OfficeBlock office={offices[1]} align="right" />
        </div>

        <div className="mt-3 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400 sm:flex-row">
          <p>© {year} Shree Nav Durga Travels. All rights reserved.</p>
          <div className="flex items-center gap-4">
            {footerLinks.map((link) => (
              <span key={link} className="hover:text-slate-600">
                {link}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
