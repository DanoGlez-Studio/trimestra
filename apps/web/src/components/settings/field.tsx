import type { ComponentProps, ReactNode } from "react";

const INPUT =
  "rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action";
const INPUT_ERROR = "border-danger focus:border-danger";

export function Field({
  label,
  className = "",
  error,
  children,
}: {
  label: string;
  className?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className={`flex flex-col gap-1.5 text-[13px] font-medium ${className}`}>
      {label}
      {children}
      {error ? (
        <span role="alert" className="text-sm font-normal text-danger">
          {error}
        </span>
      ) : null}
    </label>
  );
}

export function TextInput({
  className = "",
  invalid = false,
  ...props
}: ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <input
      className={`${INPUT} ${invalid ? INPUT_ERROR : ""} ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function TextSelect({ className = "", children, ...props }: ComponentProps<"select">) {
  return (
    <select className={`${INPUT} ${className}`.trim()} {...props}>
      {children}
    </select>
  );
}
