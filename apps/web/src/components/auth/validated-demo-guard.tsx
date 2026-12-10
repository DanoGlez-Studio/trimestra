"use client";

import type { ReactNode } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import type { ButtonVariant } from "@/components/ui/button";

/**
 * Runs validation in the capture phase so DemoGuardButton only opens when the
 * surrounding form fields are valid.
 */
export function ValidatedDemoGuard({
  demo,
  title,
  message,
  variant = "primary",
  className = "",
  children,
  onValidate,
  onAction,
}: {
  demo: boolean;
  title: string;
  message: string;
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
  onValidate: () => boolean;
  /** Runs outside the demo once the fields are valid. */
  onAction?: () => void;
}) {
  return (
    <span
      className={className ? `inline-flex ${className}` : "inline-flex w-full [&>button]:w-full"}
      onClickCapture={(event) => {
        if (!onValidate()) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <DemoGuardButton
        demo={demo}
        title={title}
        message={message}
        variant={variant}
        className="w-full"
        onAction={onAction}
      >
        {children}
      </DemoGuardButton>
    </span>
  );
}
