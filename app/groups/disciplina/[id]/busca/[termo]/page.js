import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { findDiscipline, getDisciplines, getMembershipStatuses, listGroups } from "@/lib/groups";
import GroupCatalog from "../../../../Catalog";

export async function generateMetadata({ params }) {
  const { id, termo } = await params;
  return { title: `Busca por ${termo} (disciplina #${id}) - StudyMatch` };
}

export default async function GroupsSearchByDisciplinePage({ params }) {
  const { id, termo } = await params;
  const disciplineId = Number(id);
  const q = String(termo || "").trim();
  if (!disciplineId) notFound();
  if (!q) redirect(`/groups/disciplina/${disciplineId}`);

  const discipline = await findDiscipline(disciplineId);
  if (!discipline) notFound();

  const user = await getCurrentUser();
  const disciplines = await getDisciplines();
  const groups = await listGroups({ q, disciplineId });
  const myStatus = await getMembershipStatuses(user, groups);

  return (
    <GroupCatalog
      user={user}
      groups={groups}
      myStatus={myStatus}
      disciplines={disciplines}
      q={q}
      discipline={disciplineId}
      title={`Resultados para "${q}" em ${discipline.name}`}
      subtitle="Busca por nome ou descrição dentro desta disciplina."
    />
  );
}
