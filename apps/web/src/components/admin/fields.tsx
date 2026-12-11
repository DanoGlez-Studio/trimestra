"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

const CONTROL =
  "min-h-11 w-full rounded border bg-surface px-2.5 text-sm font-normal text-ink outline-none focus:border-action";

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string;
}

function useField({ hint, error }: Omit<FieldProps, "label">) {
  const id = useId();
  return {
    id,
    control: {
      id,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": hint || error ? `${id}-help` : undefined,
      className: `${CONTROL} ${error ? "border-danger" : "border-border-strong"}`,
    },
  };
}

function Field({ id, label, hint, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-ink">
        {label}
      </label>
      {children}
      {(hint || error) && (
        <span id={`${id}-help`} className="flex flex-col gap-0.5 text-[12px]">
          {error && (
            <span role="alert" className="text-danger">
              {error}
            </span>
          )}
          {hint && <span className="text-muted">{hint}</span>}
        </span>
      )}
    </div>
  );
}

export function InputField({ label, hint, error, ...props }: FieldProps & Omit<ComponentProps<"input">, "id" | "className">) {
  const { id, control } = useField({ hint, error });
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <input autoComplete="off" {...props} {...control} />
    </Field>
  );
}

export function SelectField({ label, hint, error, ...props }: FieldProps & Omit<ComponentProps<"select">, "id" | "className">) {
  const { id, control } = useField({ hint, error });
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <select {...props} {...control} />
    </Field>
  );
}
