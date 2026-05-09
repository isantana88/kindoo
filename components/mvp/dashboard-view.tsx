'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatPhoneHref, getPublicLink, type ShopDashboardDTO } from '@/lib/kangoo';

type DashboardViewProps = {
  data: ShopDashboardDTO;
};

export function DashboardView({ data }: DashboardViewProps) {
  const [feedback, setFeedback] = useState('');
  const publicLink = getPublicLink(data.shop.slug);

  async function copyLink() {
    await navigator.clipboard.writeText(publicLink);
    setFeedback('Link copiado com sucesso.');
  }

  async function shareLink() {
    if (navigator.share) {
      await navigator.share({ title: data.shop.name, url: publicLink });
      return;
    }
    await copyLink();
  }

  return (
    <section className="dashboard-grid">
      <article className="card">
        <span className="kicker">Dashboard da barbearia</span>
        <h1 className="section-title">{data.shop.name}</h1>
        <p className="section-copy">Agenda enxuta para o barbeiro abrir, entender e compartilhar em segundos.</p>

        <div className="stats-grid">
          <div className="mini-card">
            <span className="muted">Agendamentos hoje</span>
            <strong className="big-number">{data.todayBookings.length}</strong>
          </div>
          <div className="mini-card">
            <span className="muted">Próximos clientes</span>
            <strong className="big-number">{data.upcomingBookings.length}</strong>
          </div>
          <div className="mini-card">
            <span className="muted">Horários livres hoje</span>
            <strong className="big-number">{data.freeSlotsToday.length}</strong>
          </div>
          <div className="mini-card">
            <span className="muted">Alertas</span>
            <strong className="big-number">{data.alerts.filter((item) => !item.read).length}</strong>
          </div>
        </div>

        <div className="success-card" style={{ marginTop: 18 }}>
          <strong style={{ display: 'block', marginBottom: 8 }}>Seu link público</strong>
          <div className="booking-summary">{publicLink}</div>
          <div className="grid-actions" style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-primary" onClick={copyLink}>Copiar link</button>
            <button type="button" className="btn btn-secondary" onClick={shareLink}>Compartilhar</button>
            <a href={publicLink} target="_blank" rel="noreferrer" className="btn btn-dark">Abrir página</a>
          </div>
          {feedback ? <div className="notice success" style={{ marginTop: 12 }}>{feedback}</div> : null}
        </div>

        <div className="row-actions" style={{ marginTop: 18 }}>
          <Link href="/app/onboarding" className="btn btn-secondary">Editar agenda</Link>
          <a href="/auth/signout" className="btn btn-ghost">Sair</a>
        </div>
      </article>

      <aside className="list-card">
        <h2 className="panel-title">Agenda e alertas</h2>

        <div className="list-stack">
          <div>
            <span className="badge">Hoje</span>
            <div className="list-stack" style={{ marginTop: 10 }}>
              {data.todayBookings.length ? data.todayBookings.map((booking) => (
                <div className="list-row" key={booking.id}>
                  <div>
                    <strong>{booking.time_label}</strong>
                    <div className="muted">{booking.customer_name} • {booking.service_name}</div>
                  </div>
                  <a className="badge" href={`/booking/manage/${booking.manage_token}`}>gerenciar</a>
                </div>
              )) : <div className="empty-copy">Nenhum agendamento para hoje ainda.</div>}
            </div>
          </div>

          <div>
            <span className="badge">Próximos</span>
            <div className="list-stack" style={{ marginTop: 10 }}>
              {data.upcomingBookings.length ? data.upcomingBookings.map((booking) => (
                <div className="list-row" key={booking.id}>
                  <div>
                    <strong>{booking.date_key} • {booking.time_label}</strong>
                    <div className="muted">{booking.customer_name} com {booking.barber_name}</div>
                  </div>
                  <a className="badge" href={`https://wa.me/${booking.customer_phone.replace(/\D/g, '')}`}>WhatsApp</a>
                </div>
              )) : <div className="empty-copy">Assim que entrarem reservas, elas aparecem aqui.</div>}
            </div>
          </div>

          <div>
            <span className="badge">Alertas</span>
            <div className="list-stack" style={{ marginTop: 10 }}>
              {data.alerts.length ? data.alerts.map((alert) => (
                <div className="alert-box" key={alert.id}>{alert.message}</div>
              )) : <div className="empty-copy">Nenhum aviso de atraso por enquanto.</div>}
            </div>
          </div>

          <div>
            <span className="badge">Contato</span>
            <div className="row-actions" style={{ marginTop: 10 }}>
              <a className="btn btn-secondary" href={formatPhoneHref(data.shop.phone)} target="_blank" rel="noreferrer">WhatsApp da barbearia</a>
            </div>
          </div>
        </div>
      </aside>
    </section>
  );
}
