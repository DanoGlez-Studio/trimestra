import type { ComponentProps } from "react";
import { DemoGuardButton } from "@/components/app/demo-guard";
import { Button } from "@/components/ui/button";
import { openBillingPortal } from "@/lib/actions/billing";

/** Opens the Stripe customer portal; in the demo it shows the notice instead. */
export function BillingPortalButton(props: ComponentProps<typeof DemoGuardButton>) {
  if (props.demo) return <DemoGuardButton {...props} />;
  return (
    <form action={openBillingPortal}>
      <Button type="submit" variant={props.variant ?? "secondary"} className={props.className}>
        {props.children}
      </Button>
    </form>
  );
}
