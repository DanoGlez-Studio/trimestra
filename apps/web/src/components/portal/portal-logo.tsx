/** The freelancer's logo, from their document design, or their name when they have none. */
export function PortalLogo({ name, logo, className = "" }: { name?: string | null; logo?: string | null; className?: string }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element -- a data URL: nothing to optimise
    return <img src={logo} alt={name ?? ""} className={`object-contain object-left ${className}`} />;
  }
  if (!name) return null;
  return <span className="font-display text-lg font-bold text-ink">{name}</span>;
}
