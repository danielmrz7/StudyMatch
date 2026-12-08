import "./globals.css";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/authActions";
import Form from "@/app/components/Form";

export const metadata = {
  title: "StudyMatch",
  description: "Plataforma de conexão entre estudantes para grupos de estudo.",
};

export default async function RootLayout({ children }) {
  const user = await getCurrentUser();
  return (
    <html lang="pt-BR">
      <body>
        <header className="nav">
          <div className="nav-inner">
            <Link className="brand" href="/">StudyMatch</Link>
            <nav className="nav-links">
              <Link href="/groups">Grupos</Link>
              {user && <Link href={user.role === "ADMIN" ? "/admin" : `/dashboard/${user.id}`}>Meu painel</Link>}
              {user?.role === "ADMIN" && <Link href="/groups/new">Criar grupo</Link>}
              {user?.role === "ADMIN" && <Link href="/admin">Administração</Link>}
              {!user && <Link href="/login">Entrar</Link>}
              {!user && <Link className="btn small" href="/register">Cadastrar</Link>}
              {user && (
                <>
                  <span className="muted">Olá, {user.name.split(" ")[0]}</span>
                  <Form action={logoutAction}>
                    <button className="btn secondary small" type="submit">Sair</button>
                  </Form>
                </>
              )}
            </nav>
          </div>
        </header>
        <main className="container">{children}</main>
        <footer className="footer">StudyMatch — colaboração acadêmica de forma simples e organizada.</footer>
      </body>
    </html>
  );
}
