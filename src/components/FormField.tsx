import { type ReactNode } from "react";

export function FormField({
  label,
  htmlFor,
  error,
  children,
  required,
  className,
  icon,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
  required?: boolean;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-sm font-bold text-label-blue"
      >
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {icon ? (
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-icon-blue">
            {icon}
          </span>
          {children}
        </div>
      ) : (
        children
      )}
      {error && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  "block w-full rounded-lg border border-border-blue bg-white px-3 py-2.5 font-medium text-input-value shadow-sm placeholder:font-normal placeholder:text-placeholder-blue focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-500";

export const inputWithIconClass = `${inputClass} pl-10`;

export const errorInputClass =
  "border-red-400 focus:border-red-500 focus:ring-red-200";

export function Section({
  title,
  icon,
  action,
  children,
}: {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border-blue/70 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-blue/50 bg-card-header px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2">
          {icon && <span className="text-label-blue">{icon}</span>}
          <h2 className="text-lg font-bold text-label-blue sm:text-xl">{title}</h2>
        </div>
        {action}
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}
