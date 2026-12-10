import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { isDemo } from "@/lib/mode";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  const demo = isDemo();

  return (
    <AuthShell active="login" title="Bienvenido de nuevo">
      <LoginForm demo={demo} />
    </AuthShell>
  );
}
