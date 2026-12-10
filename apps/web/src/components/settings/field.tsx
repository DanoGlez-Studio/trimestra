import type { ComponentProps, ReactNode } from "react";

const INPUT =
  "rounded border border-border-strong bg-surface px-2.5 py-2.5 text-sm font-normal text-ink outline-none focus:border-action";

export function Field({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`flex flex-col gap-1.5 text-[13px] font-medium ${className}`}>
      {label}
      {children}
    </label>
  );
}

export function TextInput({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${INPUT} ${className}`.trim()} {...props} />;
}

export function TextSelect({ className = "", children, ...props }: ComponentProps<"select">) {
  return (
    <select className={`${INPUT} ${className}`.trim()} {...props}>
      {children}
    </select>
  );
}
