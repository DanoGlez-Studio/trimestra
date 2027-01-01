import { Chip, type ChipTone } from "@/components/ui/status-chip";
import { CONTRACT_STATUS_LABEL, type ContractStatus } from "@/lib/contracts/fields";

const TONE: Record<ContractStatus, ChipTone> = {
  draft: "neutral",
  sent: "info",
  signed: "ok",
};

export function ContractStatusChip({ status }: { status: ContractStatus }) {
  return <Chip tone={TONE[status]}>{CONTRACT_STATUS_LABEL[status]}</Chip>;
}
