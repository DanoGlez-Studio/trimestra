import { PLANS } from "@/components/billing/plans";
import { getBillingAccess } from "@/lib/billing/access";
import { getMembers } from "@/lib/data/members";
import { getCurrentWorkspace } from "@/lib/workspace";
import { MembersManager } from "./members-manager";

/** Who can open this workspace: the owner invites, changes and removes people. */
export async function MembersSection() {
  const [{ members, invitations }, access, current] = await Promise.all([getMembers(), getBillingAccess(), getCurrentWorkspace()]);
  const seats = access.subscription?.planId ? PLANS[access.subscription.planId].seats : PLANS.pro.seats;
  return (
    <MembersManager
      members={members}
      invitations={invitations}
      isOwner={current.role === "owner"}
      currentUserId={current.userId}
      workspaceId={current.workspaceId}
      available={access.hasPro}
      seats={seats}
    />
  );
}
