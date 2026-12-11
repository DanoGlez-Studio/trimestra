import Link from "next/link";
import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded px-4 py-[11px] text-sm disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-subtle disabled:border-0";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "iso bg-action font-semibold text-action-ink",
  secondary: "iso iso-neutral border border-border-strong bg-surface font-medium text-ink",
  ghost: "px-2 font-medium text-link",
  danger: "border border-[#f5c2c2] bg-[#fde7e7] font-semibold text-[#b42318]",
};

export function buttonClass(variant: ButtonVariant = "primary", extra = "") {
  return `${BASE} ${VARIANTS[variant]} ${extra}`.trim();
}

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}
