import { formatDate } from "@trimestra/core";
import type { Client, Profile } from "@/lib/data";
import type { DemoContract } from "./demo-contracts";
import { FilledField } from "./filled-field";

/** City used in the contract preamble; derived from the profile address when possible. */
function placeFromProfile(profile: Profile): string {
  const parts = profile.address.split(",").map((p) => p.trim());
  const last = parts[parts.length - 1] ?? "";
  const withoutPostal = last.replace(/^\d{5}\s+/, "").trim();
  return withoutPostal || "Santa Cruz de Tenerife";
}

export function ContractDocument({
  contract,
  client,
  profile,
}: {
  contract: DemoContract;
  client: Client;
  profile: Profile;
}) {
  const place = placeFromProfile(profile);

  return (
    <article className="flex flex-col gap-3 border border-border bg-surface px-10 py-9 font-serif text-sm leading-[1.7] shadow-[0_10px_30px_rgba(11,18,32,0.08)] max-sm:px-5 max-sm:py-6">
      <h3 className="m-0 text-center font-display text-lg font-semibold tracking-[.04em]">
        CONTRATO DE PRESTACIÓN DE SERVICIOS
      </h3>

      <p className="m-0">
        En <FilledField>{place}</FilledField>, a <FilledField>{formatDate(contract.date)}</FilledField>.
      </p>

      <p className="m-0">
        <strong>De una parte</strong>, <FilledField>{profile.name}</FilledField>, con NIF{" "}
        <FilledField>{profile.nif}</FilledField>, en adelante &quot;el Prestador&quot;.
      </p>

      <p className="m-0">
        <strong>De otra parte</strong>, <FilledField>{client.name}</FilledField>, con NIF{" "}
        <FilledField>{client.nif}</FilledField> y domicilio en{" "}
        <FilledField>{client.address}</FilledField>, en adelante &quot;el Cliente&quot;.
      </p>

      <p className="m-0">
        <strong>Objeto.</strong> El Prestador desarrollará <FilledField>{contract.object}</FilledField>{" "}
        para el Cliente.
      </p>

      <p className="m-0">
        <strong>Entregables.</strong> Quedan incluidos{" "}
        <FilledField>{contract.deliverables}</FilledField>.
      </p>

      <p className="m-0">
        <strong>Pago.</strong> La contraprestación se abonará según{" "}
        <FilledField>{contract.payment}</FilledField>, previa factura del Prestador.
      </p>

      <p className="m-0">
        <strong>Confidencialidad.</strong> Cada parte guardará secreto sobre la información de la
        otra a la que acceda con motivo de este contrato, salvo obligación legal.
      </p>

      <p className="m-0">
        <strong>Propiedad intelectual.</strong> Los derechos sobre los entregables pasan al Cliente
        tras el pago íntegro, sin perjuicio de las herramientas y know-how previos del Prestador.
      </p>

      <p className="m-0">
        <strong>Jurisdicción.</strong> Este contrato se rige por la ley española. Las partes se
        someten a los juzgados del domicilio del Prestador.
      </p>
    </article>
  );
}
