import Link from 'next/link';
import { GoogleLoginButton } from '@/components/auth/google-login-button';

export default function EntrarPage() {
  return (
    <main className="page">
      <div className="container">
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="brand-mark">K</span>
            <span>Kangoo</span>
          </Link>
        </header>

        <section className="two-col">
          <article className="card">
            <span className="kicker">Login do barbeiro</span>
            <h1 className="section-title">Entre com Google e publique sua agenda.</h1>
            <p className="section-copy">
              Sem telas complexas. Você entra, cadastra nome da barbearia, telefone, serviços, horários e já sai com um link compartilhável.
            </p>
            <GoogleLoginButton redirectPath="/app/onboarding" label="Entrar com Google" className="btn-full" />
          </article>
          <aside className="panel">
            <h2 className="panel-title">O que acontece depois</h2>
            <div className="list-stack">
              <div className="list-row"><span>Cadastro rápido da barbearia</span><span className="badge">1 min</span></div>
              <div className="list-row"><span>Link automático para compartilhar</span><span className="badge success">instantâneo</span></div>
              <div className="list-row"><span>Dashboard enxuto para ver agenda</span><span className="badge">mobile</span></div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
