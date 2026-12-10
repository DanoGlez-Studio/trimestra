/** Placeholder for the self-employed person's logo until uploads exist. */
export function PortalLogo({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center bg-surface-muted text-xs text-muted ${className}`}
      aria-hidden="true"
    >
      Logo del autónomo
    </div>
  );
}
