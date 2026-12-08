import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDisciplines, getMembershipStatuses, listGroups } from "@/lib/groups";
import GroupCatalog from "./Catalog";

export const metadata = { title: "Grupos - StudyMatch" };

export default async function GroupsPage({ searchParams }) {
  const params = await searchParams;
  const q = String(params?.q || "").trim();
  const discipline = Number(params?.discipline || 0);

  // Compatibilidade: URLs antigas com query string passam a apontar
  // para as novas rotas dinâmicas por caminho.
  if (discipline && q) redirect(`/groups/disciplina/${discipline}/busca/${encodeURIComponent(q)}`);
  if (discipline) redirect(`/groups/disciplina/${discipline}`);
  if (q) redirect(`/groups/busca/${encodeURIComponent(q)}`);

  const user = await getCurrentUser();
  const disciplines = await getDisciplines();
  const groups = await listGroups();
  const myStatus = await getMembershipStatuses(user, groups);

  return (
    <GroupCatalog
      user={user}
      groups={groups}
      myStatus={myStatus}
      disciplines={disciplines}
      error={params?.error}
      title="Grupos de estudo"
      subtitle="Explore grupos públicos e solicite participação nos temas do seu interesse."
    />
  );
}
