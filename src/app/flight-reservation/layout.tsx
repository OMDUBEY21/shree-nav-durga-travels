import type { Metadata } from "next";

/** Flight pages hold customer records: keep them out of search engines. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function FlightLayout({ children }: { children: React.ReactNode }) {
  return children;
}
