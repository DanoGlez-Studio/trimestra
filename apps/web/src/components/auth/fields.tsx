import type { ComponentProps, ReactNode } from "react";

export const AUTH_INPUT =
  "rounded border border-border-strong bg-surface px-3 py-3 text-sm font-normal text-ink outline-none focus:border-action";

export const AUTH_INPUT_ERROR = "border-danger focus:border-danger";

export function AuthField({
  label,
  htmlFor,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 text-[13px] font-medium text-ink ${className}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}

export function AuthInput({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${AUTH_INPUT} ${className}`.trim()} {...props} />;
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <span id={id} role="alert" className="text-[12px] font-normal text-danger">
      {children}
    </span>
  );
}
