import Link from "next/link";
import Form from "@/app/components/Form";
import { requestJoinAction, searchGroupsAction } from "@/app/actions/groupActions";

// Catálogo compartilhado pelas rotas dinâmicas de grupos.
export default function GroupCatalog({
  user,
  groups,
  myStatus,
  disciplines,
  q = "",
  discipline = "",
  title,
  subtitle,
  error,
}) {
  const isStudent = user?.role === "STUDENT";
  const activeDiscipline = discipline ? Number(discipline) : 0;

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
        </div>
        {user?.role === "ADMIN" && <Link className="btn" href="/groups/new">Criar grupo</Link>}
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <Form action={searchGroupsAction} className="row" style={{ alignItems: "end" }}>
          <label style={{ flex: 1, minWidth: 220 }}>Buscar
            <input name="q" defaultValue={q} placeholder="Nome ou descrição" />
          </label>
          <label style={{ minWidth: 220 }}>Disciplina
            <select name="discipline" defaultValue={discipline ? String(discipline) : ""}>
              <option value="">Todas</option>
              {disciplines.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <button className="btn" type="submit">Filtrar</button>
          <Link className="btn secondary" href="/groups">Limpar</Link>
        </Form>

        {disciplines.length > 0 && (
          <div className="row" style={{ marginTop: 12, flexWrap: "wrap", gap: 8 }}>
            {disciplines.map((d) => (
              <Link
                key={d.id}
                className={activeDiscipline === Number(d.id) ? "badge ok" : "badge"}
                href={`/groups/disciplina/${d.id}`}
                style={{ textDecoration: "none" }}
              >
                {d.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid">
        {groups.length === 0 && <div className="card"><p className="muted">Nenhum grupo encontrado.</p></div>}
        {groups.map((g) => {
          const status = myStatus[g.id];
          const full = Number(g.member_count) >= Number(g.max_members);
          return (
            <div className="card" key={g.id}>
              <p className="muted">{g.discipline_name} · {g.modality}</p>
              <h3>{g.name}</h3>
              <p>{g.description}</p>
              <p className="meta">{g.member_count}/{g.max_members} participantes · Criado por {g.creator_name}</p>
              <div className="row" style={{ marginTop: 10 }}>
                <Link className="btn secondary small" href={`/groups/${g.id}`}>Ver detalhes</Link>
                {isStudent && !status && !full && (
                  <Form action={requestJoinAction}>
                    <input type="hidden" name="group_id" value={g.id} />
                    <button className="btn small" type="submit">Solicitar participação</button>
                  </Form>
                )}
                {isStudent && !status && full && <span className="badge bad">Lotado</span>}
                {status === "PENDENTE" && <span className="badge warn">Solicitação pendente</span>}
                {status === "APROVADA" && <span className="badge ok">Aprovado</span>}
                {status === "REJEITADA" && <span className="badge bad">Solicitação rejeitada</span>}
                {status === "MEMBRO" && <span className="badge ok">Membro</span>}
                {user?.role === "ADMIN" && <span className="muted">Acesso de moderação</span>}
                {!user && <span className="muted">Faça login para solicitar entrada.</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
