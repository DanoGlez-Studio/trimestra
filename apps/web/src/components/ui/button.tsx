import Link from "next/link";
import type { ComponentProps } from "react";

export type ButtonVariant = "primary" | "brand" | "secondary" | "chrome" | "ghost" | "danger";

/** The `btn*` classes are in globals.css, in the components layer: utilities in `className` override them. */
const BASE =
  "btn disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-subtle disabled:border-0";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "btn-primary iso",
  /** Teal: main action on the always-dark areas. */
  brand: "btn-brand iso iso-brand",
  secondary: "btn-secondary iso iso-neutral",
  /** Outline, for the always-dark areas. */
  chrome: "btn-chrome iso iso-chrome",
  ghost: "btn-ghost",
  danger: "btn-danger",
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
