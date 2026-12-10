import type { Metadata } from "next";
import { InstallGuide } from "@/components/web/install-guide";

export const metadata: Metadata = {
  title: "Instalar",
  description:
    "Instala Trimestra self-hosted con Docker Compose: requisitos, telemetría y cómo desactivarla.",
};

export default function InstalarPage() {
  return <InstallGuide />;
}
