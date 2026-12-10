import type { Profile } from "@/lib/data";

export function PortalFooter({ profile }: { profile?: Profile }) {
  return (
    <footer className="px-6 pb-8 pt-3 text-center text-xs text-subtle max-sm:px-4">
      {profile ? (
        <>
          {profile.name} · NIF {profile.nif} · Gestionado con Trimestra
        </>
      ) : (
        <>Gestionado con Trimestra</>
      )}
    </footer>
  );
}
