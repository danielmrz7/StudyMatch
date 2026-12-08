import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";

// Mantém /dashboard funcionando, redirecionando para a rota dinâmica do usuário.
export default async function DashboardIndexPage() {
  const user = await requireStudent();
  redirect(`/dashboard/${user.id}`);
}
