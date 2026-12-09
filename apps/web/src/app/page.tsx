import { redirect } from "next/navigation";

// The public landing page comes later; for now the root opens the app.
export default function Home() {
  redirect("/app");
}
