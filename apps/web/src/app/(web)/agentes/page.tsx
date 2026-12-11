import type { Metadata } from "next";
import { AgentsGuide } from "@/components/web/agents-guide";

export const metadata: Metadata = {
  title: "Conecta tu asistente de IA",
  description: "Cómo conectar Claude, Cursor y otros asistentes de IA a tu cuenta de Trimestra, paso a paso.",
};

export default function AgentesPage() {
  return <AgentsGuide />;
}
