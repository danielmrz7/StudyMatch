import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export const metadata = { title: "Administração - StudyMatch" };

export default async function AdminPage() {
  await requireAdmin();
  const [users] = await query("SELECT COUNT(*) AS total FROM users WHERE role='STUDENT'");
  const [groups] = await query("SELECT COUNT(*) AS total FROM study_groups");
  const [pending] = await query(
    `SELECT COUNT(*) AS total FROM membership_requests mr
     JOIN users u ON u.id = mr.user_id AND u.role = 'STUDENT'
     WHERE mr.status='PENDENTE'`
  );
  const [members] = await query(
    `SELECT COUNT(*) AS total FROM group_members gm
     JOIN users u ON u.id = gm.user_id AND u.role = 'STUDENT'`
  );
  const [posts] = await query("SELECT COUNT(*) AS total FROM posts");

  const cards = [
    { label: "Estudantes cadastrados", value: users.total, href: "/admin/users" },
    { label: "Grupos existentes", value: groups.total, href: "/admin/groups" },
    { label: "Solicitações pendentes", value: pending.total, href: "/admin/requests" },
    { label: "Participações (membros)", value: members.total, href: "/admin/groups" },
    { label: "Publicações realizadas", value: posts.total, href: "/admin/groups" },
  ];

  return (
    <div className="stack">
      <h1>Painel administrativo</h1>
      <p className="muted">Gerencie usuários, grupos, disciplinas e solicitações da plataforma.</p>
      <div className="grid">
        {cards.map((c) => (
          <div className="card" key={c.label}>
            <h3>{c.value}</h3>
            <p className="muted">{c.label}</p>
            <Link href={c.href}>Acessar</Link>
          </div>
        ))}
      </div>
      <div className="grid">
        <div className="card">
          <h3>Disciplinas</h3>
          <p className="muted">Cadastre e organize as disciplinas disponíveis.</p>
          <Link className="btn small" href="/admin/disciplines">Gerenciar disciplinas</Link>
        </div>
        <div className="card">
          <h3>Solicitações</h3>
          <p className="muted">Aprove ou rejeite pedidos de participação nos grupos.</p>
          <Link className="btn small" href="/admin/requests">Gerenciar solicitações</Link>
        </div>
        <div className="card">
          <h3>Grupos</h3>
          <p className="muted">Consulte e remova grupos quando necessário.</p>
          <Link className="btn small" href="/admin/groups">Gerenciar grupos</Link>
        </div>
      </div>
    </div>
  );
}
