import "server-only";
import { ActionError } from "@/lib/actions/common";
import { clientsOf, profileOf } from "@/lib/data";
import { contractsOf, type Contract } from "@/lib/data/contracts";
import type { Client, Profile } from "@/lib/data/types";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import { contractEmail } from "@/lib/emails/templates";
import { contractPdfFilename, renderContractPdf } from "@/lib/pdf/contract-pdf";
import { missingFields, signersOf } from "./fields";

/** The PDF of a contract, as it is downloaded and emailed. */
export function contractPdf(contract: Contract, client: Client, profile: Profile): Promise<Uint8Array> {
  return renderContractPdf({
    heading: contract.heading,
    body: contract.body,
    values: contract.values,
    signers: signersOf(contract.values, { me: profile.name, client: client.name }),
  });
}

/**
 * Emails a contract of a workspace to its client, with the PDF attached. A
 * contract with gaps is not sent: the client would read "[precio]".
 */
export async function emailContract(workspaceId: string, contractId: string): Promise<{ to: string; delivered: boolean }> {
  const [[contract], clients, profile] = await Promise.all([
    contractsOf(workspaceId, contractId),
    clientsOf(workspaceId),
    profileOf(workspaceId),
  ]);
  const client = contract && clients.find((item) => item.id === contract.clientId);
  if (!contract || !client) throw new ActionError("El contrato no existe.");

  const missing = missingFields(contract.body, contract.values);
  if (missing.length > 0) {
    throw new ActionError(`Antes de enviarlo, rellena: ${missing.slice(0, 4).join(", ")}${missing.length > 4 ? " y otros" : ""}.`);
  }
  const to = client.email.trim();
  if (!to) throw new ActionError("El cliente no tiene email. Añádelo en su ficha.");

  const pdf = await contractPdf(contract, client, profile);
  const filename = contractPdfFilename(client.name);
  await sendEmail({
    to,
    replyTo: profile.email || undefined,
    ...contractEmail(profile, {
      clientName: client.name,
      heading: contract.heading,
      date: contract.date,
      pdf: { name: filename, bytes: pdf.byteLength },
    }),
    attachments: [{ filename, content: pdf, contentType: "application/pdf" }],
  });
  return { to, delivered: isEmailConfigured() };
}
