import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDisciplines, getMembershipStatuses, listGroups } from "@/lib/groups";
import GroupCatalog from "../../Catalog";

export async function generateMetadata({ params }) {
  const { termo } = await params;
  return { title: `Busca por ${termo} - StudyMatch` };
}

export default async function GroupsSearchPage({ params, searchParams }) {
  const { termo } = await params;
  const q = String(termo || "").trim();
  if (!q) redirect("/groups");

  const sp = await searchParams;
  const disciplineId = Number(sp?.discipline || 0);
  if (disciplineId) redirect(`/groups/disciplina/${disciplineId}/busca/${encodeURIComponent(q)}`);

  const user = await getCurrentUser();
  const disciplines = await getDisciplines();
  const groups = await listGroups({ q });
  const myStatus = await getMembershipStatuses(user, groups);

  return (
    <GroupCatalog
      user={user}
      groups={groups}
      myStatus={myStatus}
      disciplines={disciplines}
      q={q}
      title={`Resultados para "${q}"`}
      subtitle="Busca por nome ou descrição do grupo."
    />
  );
}
