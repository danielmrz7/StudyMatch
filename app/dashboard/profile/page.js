import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// URL antiga mantida como redirect para a rota dinâmica /users/[id].
export default async function ProfileRedirectPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  redirect(`/users/${user.id}`);
}
