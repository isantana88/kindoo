'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { GoogleLoginButton } from '@/components/auth/google-login-button';
import { createSupabaseBrowserClient, hasSupabaseEnv } from '@/lib/supabase/client';
import { getDateChoices, type PublicShopDTO } from '@/lib/kangoo';

type PublicBookingFlowProps = {
  shop: PublicShopDTO;
};

type AuthUser = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
};

export function PublicBookingFlow({ shop }: PublicBookingFlowProps) {
  const dateChoices = useMemo(() => getDateChoices(), []);
  const [selectedDate, setSelectedDate] = useState(dateChoices[0]);
  const [serviceId, setServiceId] = useState(shop.services[0]?.id ?? '');
  const [barberId, setBarberId] = useState(shop.barbers[0]?.id ?? '');
  const [timeLabel, setTimeLabel] = useState('');
  const [phone, setPhone] = useState('');
  const [reservedTimes, setReservedTimes] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [loadingBooking, setLoadingBooking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bookingToken, setBookingToken] = useState('');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadUser() {
      if (!hasSupabaseEnv()) {
        setAuthReady(true);
        return;
      }
      const supabase = createSupabaseBrowserClient();
      const { data } = await supabase.auth.getUser();
      if (mounted) {
        setUser((data.user as AuthUser | null) ?? null);
        setAuthReady(true);
      }
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser((session?.user as AuthUser | null) ?? null);
      });
      return () => listener.subscription.unsubscribe();
    }

    const cleanupPromise = loadUser();
    return () => {
      mounted = false;
      Promise.resolve(cleanupPromise).then((cleanup) => cleanup?.());
    };
  }, []);

  useEffect(() => {
    async function loadReservedTimes() {
      setLoadingSlots(true);
      setError('');
      const response = await fetch(`/api/public/${shop.slug}?dateKey=${encodeURIComponent(selectedDate.dateKey)}`);
      const json = await response.json();
      setReservedTimes(Array.isArray(json.reservedTimes) ? json.reservedTimes : []);
      setLoadingSlots(false);
      setTimeLabel('');
    }

    void loadReservedTimes();
  }, [selectedDate.dateKey, shop.slug]);

  const freeSlots = shop.slots.filter((slot) => slot.active && !reservedTimes.includes(slot.time_label));
  const customerName = String(user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || 'Cliente');

  async function handleBooking() {
    if (!serviceId || !barberId || !timeLabel) {
      setError('Escolha serviço, barbeiro e horário.');
      return;
    }

    if (!phone.trim()) {
      setError('Informe seu telefone para confirmar o agendamento.');
      return;
    }

    try {
      setLoadingBooking(true);
      setError('');
      setSuccess('');
      const response = await fetch(`/api/public/${shop.slug}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName,
          customer_phone: phone,
          service_id: serviceId,
          barber_id: barberId,
          date_key: selectedDate.dateKey,
          date_label: selectedDate.label,
          time_label: timeLabel,
        }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Não foi possível confirmar o agendamento.');
      setBookingToken(String(json.token));
      setSuccess('Agendamento confirmado com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível confirmar o agendamento.');
    } finally {
      setLoadingBooking(false);
    }
  }

  return (
    <section className="booking-layout">
      <article className="card">
        <span className="kicker">{shop.name}</span>
        <h1 className="section-title">Agende em poucos toques.</h1>
        <p className="section-copy">Escolha serviço, barbeiro e horário livre. Tudo pensado para mobile e sem atrito.</p>

        {!authReady ? <div className="notice">Carregando login...</div> : null}

        {authReady && !user ? (
          <div className="success-card" style={{ marginTop: 18 }}>
            <strong style={{ display: 'block', marginBottom: 8 }}>Entrar para continuar</strong>
            <p className="section-copy">Use seu Google para confirmar e depois gerenciar o agendamento.</p>
            <GoogleLoginButton redirectPath={`/${shop.slug}`} label="Entrar com Google" className="btn-full" />
          </div>
        ) : null}

        {user ? (
          <div className="list-stack" style={{ marginTop: 18 }}>
            <div className="booking-step">
              <div className="step-head"><div className="step-index">1</div><div className="step-title">Escolha a data</div></div>
              <div className="choice-grid">
                {dateChoices.map((choice) => (
                  <button
                    type="button"
                    key={choice.id}
                    className={`choice ${selectedDate.id === choice.id ? 'active' : ''}`}
                    onClick={() => setSelectedDate(choice)}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="booking-step">
              <div className="step-head"><div className="step-index">2</div><div className="step-title">Escolha o serviço</div></div>
              <div className="choice-grid">
                {shop.services.map((service) => (
                  <button
                    type="button"
                    key={service.id}
                    className={`choice ${serviceId === service.id ? 'active' : ''}`}
                    onClick={() => setServiceId(service.id || '')}
                  >
                    {service.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="booking-step">
              <div className="step-head"><div className="step-index">3</div><div className="step-title">Escolha o barbeiro</div></div>
              <div className="choice-grid">
                {shop.barbers.map((barber) => (
                  <button
                    type="button"
                    key={barber.id}
                    className={`choice ${barberId === barber.id ? 'active' : ''}`}
                    onClick={() => setBarberId(barber.id || '')}
                  >
                    {barber.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="booking-step">
              <div className="step-head"><div className="step-index">4</div><div className="step-title">Escolha o horário</div></div>
              {loadingSlots ? <div className="notice">Carregando horários livres...</div> : null}
              <div className="choice-grid">
                {freeSlots.map((slot) => (
                  <button
                    type="button"
                    key={slot.time_label}
                    className={`choice ${timeLabel === slot.time_label ? 'active' : ''}`}
                    onClick={() => setTimeLabel(slot.time_label)}
                  >
                    {slot.time_label}
                  </button>
                ))}
              </div>
              {!loadingSlots && !freeSlots.length ? <div className="notice error">Sem horários livres para essa data.</div> : null}
            </div>

            <div className="booking-step">
              <div className="step-head"><div className="step-index">5</div><div className="step-title">Confirmar</div></div>
              <div className="field">
                <label htmlFor="customer-phone">Seu telefone</label>
                <input id="customer-phone" className="input" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="(11) 99999-9999" />
              </div>
              <div className="booking-summary" style={{ marginTop: 12 }}>
                <strong>{customerName}</strong>
                <div className="muted">{selectedDate.label} • {timeLabel || 'Escolha um horário'}</div>
              </div>
              <div className="row-actions" style={{ marginTop: 14 }}>
                <button type="button" className="btn btn-primary" onClick={handleBooking} disabled={loadingBooking}>
                  {loadingBooking ? 'Confirmando...' : 'Confirmar agendamento'}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {error ? <div className="notice error" style={{ marginTop: 16 }}>{error}</div> : null}
        {success ? <div className="notice success" style={{ marginTop: 16 }}>{success}</div> : null}
      </article>

      <aside className="panel">
        <h2 className="panel-title">Sua reserva</h2>
        <div className="list-stack">
          <div className="list-row"><span>Barbearia</span><strong>{shop.name}</strong></div>
          <div className="list-row"><span>Data</span><strong>{selectedDate.label}</strong></div>
          <div className="list-row"><span>Horário</span><strong>{timeLabel || 'Selecione'}</strong></div>
          <div className="list-row"><span>Serviços</span><strong>{shop.services.length}</strong></div>
          <div className="list-row"><span>Barbeiros</span><strong>{shop.barbers.length}</strong></div>
        </div>

        {bookingToken ? (
          <div className="success-card" style={{ marginTop: 18 }}>
            <strong style={{ display: 'block', marginBottom: 8 }}>Tudo certo ✅</strong>
            <p className="section-copy">Seu agendamento já pode ser gerenciado a qualquer momento.</p>
            <div className="grid-actions">
              <Link href={`/booking/manage/${bookingToken}`} className="btn btn-primary">Gerenciar agendamento</Link>
              <a href={`https://wa.me/${shop.phone.replace(/\D/g, '')}`} className="btn btn-secondary" target="_blank" rel="noreferrer">Falar com a barbearia</a>
            </div>
          </div>
        ) : null}
      </aside>
    </section>
  );
}
