import Link from "next/link";
import { registerAction } from "@/app/actions/authActions";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Form from "@/app/components/Form";

export const metadata = { title: "Cadastro - StudyMatch" };

export default async function RegisterPage({ searchParams }) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : `/dashboard/${user.id}`);
  const params = await searchParams;
  const error = params?.error;

  return (
    <div className="stack" style={{ maxWidth: 640 }}>
      <h1>Criar conta</h1>
      <p className="muted">Cadastre-se para participar dos grupos de estudo.</p>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <Form action={registerAction}>
          <label>Nome *
            <input name="name" required placeholder="Seu nome completo" />
          </label>
          <label>E-mail *
            <input name="email" type="email" required placeholder="voce@exemplo.com" />
          </label>
          <label>Senha *
            <input name="password" type="password" required minLength={6} placeholder="Mínimo 6 caracteres" />
          </label>
          <label>Instituição de ensino
            <input name="institution" placeholder="Ex.: UFCG" />
          </label>
          <label>Curso
            <input name="course" placeholder="Ex.: Ciência da Computação" />
          </label>
          <label>Disciplinas de interesse
            <input name="interests" placeholder="Ex.: Programação Web, Banco de Dados" />
          </label>
          <label>Biografia
            <textarea name="bio" placeholder="Conte um pouco sobre você e seus objetivos de estudo." />
          </label>
          <button className="btn" type="submit">Criar conta</button>
        </Form>
      </div>
      <p className="muted">Já tem conta? <Link href="/login">Entrar</Link></p>
    </div>
  );
}
