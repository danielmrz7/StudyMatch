import Link from "next/link";
import { query } from "@/lib/db";

export default async function HomePage() {
  let groups = [];
  try {
    groups = await query(
      `SELECT g.id, g.name, g.description, g.modality, d.name AS discipline_name
       FROM study_groups g
       JOIN disciplines d ON d.id = g.discipline_id
       ORDER BY g.created_at DESC LIMIT 3`
    );
  } catch (e) {
    groups = [];
  }

  return (
    <div className="stack">
      <section className="hero">
        <h1>Encontre seu grupo de estudo ideal.</h1>
        <p>
          O StudyMatch conecta estudantes por disciplina e objetivo de aprendizagem.
          Descubra grupos públicos, participe de discussões e organize encontros para
          estudar com mais foco e colaboração.
        </p>
        <div className="row" style={{ marginTop: 18 }}>
          <Link className="btn" href="/groups">Explorar grupos</Link>
          <Link className="btn secondary" href="/login">Entrar</Link>
          <Link className="btn secondary" href="/register">Criar conta</Link>
        </div>
      </section>

      <section className="stack">
        <h2 className="section-title">Grupos em destaque</h2>
        <div className="grid">
          {groups.length === 0 && (
            <div className="card">
              <p className="muted">Nenhum grupo cadastrado ainda. Seja o primeiro a criar um grupo.</p>
            </div>
          )}
          {groups.map((g) => (
            <div className="card" key={g.id}>
              <p className="muted">{g.discipline_name} · {g.modality}</p>
              <h3>{g.name}</h3>
              <p>{g.description}</p>
              <Link href={`/groups/${g.id}`}>Ver detalhes</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="grid">
        <div className="card">
          <h3>Grupos públicos</h3>
          <p className="muted">Qualquer pessoa pode consultar os grupos disponíveis e conhecer seus objetivos.</p>
        </div>
        <div className="card">
          <h3>Participação com aprovação</h3>
          <p className="muted">A entrada nos grupos passa por solicitação e análise administrativa, garantindo organização.</p>
        </div>
        <div className="card">
          <h3>Colaboração real</h3>
          <p className="muted">Membros aprovados compartilham materiais, publicam dúvidas e organizam encontros.</p>
        </div>
      </section>
    </div>
  );
}
