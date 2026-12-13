import type { ReactNode } from "react";
import { inputClass, inputWithIconClass, errorInputClass } from "@/components/FormField";

export const fieldClass = (error: unknown, extra = "") => `${inputClass} ${extra} ${error ? errorInputClass : ""}`;
export const iconFieldClass = (error: unknown, extra = "") =>
  `${inputWithIconClass} ${extra} ${error ? errorInputClass : ""}`;

export function SubHeading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className="mb-4 flex items-center gap-2 rounded-lg bg-card-header px-3 py-2 text-base font-bold text-label-blue">
      {icon}
      {children}
    </h3>
  );
}

export function FieldError({ message }: { message?: string }) {
  return message ? (
    <p className="mt-1 text-xs text-red-600" role="alert">
      {message}
    </p>
  ) : null;
}

export function Options({ values, placeholder }: { values: string[]; placeholder: string }) {
  return (
    <>
      <option value="">{placeholder}</option>
      {values.map((v) => (
        <option key={v} value={v}>
          {v}
        </option>
      ))}
    </>
  );
}
