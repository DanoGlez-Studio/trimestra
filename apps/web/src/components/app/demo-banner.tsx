import Link from "next/link";

export function DemoBanner() {
  return (
    <div
      role="region"
      aria-label="Aviso de demo"
      className="flex flex-wrap items-center gap-3 border-b border-[#f0d58a] bg-[#fff4d6] px-5 py-2.5 text-sm text-[#4a3500]"
    >
      <span className="bg-[#4a3500] px-[7px] py-[3px] text-[11px] font-bold tracking-[.08em] text-[#fff4d6]">DEMO</span>
      <span className="flex-[1_1_320px]">
        Estás en la demo: todos los datos son ficticios y se borran cada día a las 00:00. Los emails y pagos no se
        envían de verdad.
      </span>
      <Link href="/registro" className="bg-[#0b1220] px-3.5 py-2 text-[13px] font-semibold text-white">
        Crear mi cuenta
      </Link>
      <Link href="/instalar" className="text-[13px] font-semibold text-[#4a3500] underline">
        Instálalo tú (Docker)
      </Link>
    </div>
  );
}
