import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { findDiscipline, getDisciplines, getMembershipStatuses, listGroups } from "@/lib/groups";
import GroupCatalog from "../../Catalog";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Grupos da disciplina #${id} - StudyMatch` };
}

export default async function GroupsByDisciplinePage({ params, searchParams }) {
  const { id } = await params;
  const disciplineId = Number(id);
  if (!disciplineId) notFound();

  const sp = await searchParams;
  const q = String(sp?.q || "").trim();
  if (q) redirect(`/groups/disciplina/${disciplineId}/busca/${encodeURIComponent(q)}`);

  const discipline = await findDiscipline(disciplineId);
  if (!discipline) notFound();

  const user = await getCurrentUser();
  const disciplines = await getDisciplines();
  const groups = await listGroups({ disciplineId });
  const myStatus = await getMembershipStatuses(user, groups);

  return (
    <GroupCatalog
      user={user}
      groups={groups}
      myStatus={myStatus}
      disciplines={disciplines}
      discipline={disciplineId}
      title={`Grupos de ${discipline.name}`}
      subtitle={`Grupos públicos vinculados à disciplina ${discipline.name}.`}
    />
  );
}
