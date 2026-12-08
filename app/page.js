import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = {
  title: "StudyMatch",
  description: "Plataforma de conexão entre estudantes para grupos de estudo.",
};

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : `/dashboard/${user.id}`);

  return (
    <div className="stack" style={{ maxWidth: 760, margin: "24px auto 0" }}>
      <div style={{ textAlign: "center" }}>
        <p className="muted" style={{ margin: "0 0 10px", fontWeight: 700, letterSpacing: 0.6, color: "#0f766e" }}>
          STUDYMATCH
        </p>
        <h1 style={{ marginBottom: 8 }}>Como você quer entrar?</h1>
        <p className="muted">Escolha o tipo de acesso para continuar.</p>
      </div>

      <div className="grid" style={{ marginTop: 8 }}>
        <div className="card" style={{ padding: 28 }}>
          <p className="muted" style={{ marginTop: 0, fontWeight: 700, letterSpacing: 0.4 }}>ALUNO</p>
          <h2 style={{ margin: "6px 0 10px", color: "#134e4a" }}>Área do aluno</h2>
          <p className="muted" style={{ lineHeight: 1.6 }}>
            Acesse para participar de grupos, acompanhar solicitações, publicar dúvidas e organizar seus estudos.
          </p>
          <div style={{ marginTop: 18 }}>
            <Link className="btn" href="/login/aluno">Entrar como aluno</Link>
          </div>
        </div>

        <div className="card" style={{ padding: 28 }}>
          <p className="muted" style={{ marginTop: 0, fontWeight: 700, letterSpacing: 0.4 }}>ADMINISTRADOR</p>
          <h2 style={{ margin: "6px 0 10px", color: "#134e4a" }}>Área administrativa</h2>
          <p className="muted" style={{ lineHeight: 1.6 }}>
            Acesse para gerenciar usuários, grupos, disciplinas e solicitações da plataforma.
          </p>
          <div style={{ marginTop: 18 }}>
            <Link className="btn secondary" href="/login/admin">Entrar como admin</Link>
          </div>
        </div>
      </div>

      <p className="muted" style={{ textAlign: "center" }}>
        Não tem conta? <Link href="/register">Cadastre-se como aluno</Link>
      </p>
    </div>
  );
}
