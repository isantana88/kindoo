'use client';

import { useEffect, useMemo, useState } from 'react';
import { getDateChoices, type BookingManageDTO } from '@/lib/kangoo';

type ManageBookingViewProps = {
  initialBooking: BookingManageDTO;
};

export function ManageBookingView({ initialBooking }: ManageBookingViewProps) {
  const dateChoices = useMemo(() => getDateChoices(), []);
  const [booking, setBooking] = useState(initialBooking);
  const [selectedDateKey, setSelectedDateKey] = useState(initialBooking.date_key);
  const [selectedDateLabel, setSelectedDateLabel] = useState(initialBooking.date_label);
  const [selectedTime, setSelectedTime] = useState(initialBooking.time_label);
  const [reservedTimes, setReservedTimes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadReservedTimes() {
      const response = await fetch(`/api/public/${booking.shop.slug}?dateKey=${encodeURIComponent(selectedDateKey)}`);
      const json = await response.json();
      setReservedTimes(Array.isArray(json.reservedTimes) ? json.reservedTimes : []);
    }

    void loadReservedTimes();
  }, [booking.shop.slug, selectedDateKey]);

  const freeSlots = booking.shop.slots.filter((slot) => {
    if (!slot.active) return false;
    if (slot.time_label === booking.time_label && selectedDateKey === booking.date_key) return true;
    return !reservedTimes.includes(slot.time_label);
  });

  async function updateBooking(payload: Record<string, unknown>, successMessage: string) {
    try {
      setLoading(true);
      setError('');
      setMessage('');
      const response = await fetch(`/api/booking/${booking.token}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Não foi possível atualizar o agendamento.');
      if (json.booking) setBooking(json.booking);
      setMessage(successMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível atualizar o agendamento.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="manage-layout">
      <article className="card">
        <span className="kicker">Gestão do agendamento</span>
        <h1 className="section-title">{booking.customer_name}</h1>
        <p className="section-copy">Cancele, remarque ou avise atraso sem fricção.</p>

        <div className="list-stack">
          <div className="list-row"><span>Barbearia</span><strong>{booking.shop.name}</strong></div>
          <div className="list-row"><span>Serviço</span><strong>{booking.service_name}</strong></div>
          <div className="list-row"><span>Barbeiro</span><strong>{booking.barber_name}</strong></div>
          <div className="list-row"><span>Quando</span><strong>{booking.date_label} • {booking.time_label}</strong></div>
          <div className="list-row"><span>Status</span><span className={`badge ${booking.status === 'cancelled' ? 'danger' : 'success'}`}>{booking.status === 'cancelled' ? 'cancelado' : 'confirmado'}</span></div>
        </div>

        {message ? <div className="notice success" style={{ marginTop: 16 }}>{message}</div> : null}
        {error ? <div className="notice error" style={{ marginTop: 16 }}>{error}</div> : null}

        <div className="manage-actions" style={{ marginTop: 18 }}>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => updateBooking({ action: 'cancel' }, 'Agendamento cancelado.')}
            disabled={loading || booking.status === 'cancelled'}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => updateBooking({ action: 'delay', minutes: 10 }, 'Aviso de atraso enviado.')}
            disabled={loading || booking.status === 'cancelled'}
          >
            Avisar atraso de 10 min
          </button>
        </div>
      </article>

      <aside className="panel">
        <h2 className="panel-title">Remarcar</h2>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="date-choice">Nova data</label>
            <select
              id="date-choice"
              className="input"
              value={selectedDateKey}
              onChange={(event) => {
                const choice = dateChoices.find((item) => item.dateKey === event.target.value);
                setSelectedDateKey(event.target.value);
                setSelectedDateLabel(choice?.label || event.target.value);
                setSelectedTime('');
              }}
            >
              {dateChoices.map((choice) => (
                <option key={choice.dateKey} value={choice.dateKey}>{choice.label}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <span className="fieldset-title">Novo horário</span>
            <div className="choice-grid">
              {freeSlots.map((slot) => (
                <button
                  type="button"
                  key={slot.time_label}
                  className={`choice ${selectedTime === slot.time_label ? 'active' : ''}`}
                  onClick={() => setSelectedTime(slot.time_label)}
                >
                  {slot.time_label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={loading || booking.status === 'cancelled' || !selectedTime}
            onClick={() => updateBooking({ action: 'reschedule', date_key: selectedDateKey, date_label: selectedDateLabel, time_label: selectedTime }, 'Agendamento remarcado com sucesso.')}
          >
            Confirmar remarcação
          </button>

          <a href={`https://wa.me/${booking.shop.phone.replace(/\D/g, '')}`} className="btn btn-dark" target="_blank" rel="noreferrer">
            Falar com a barbearia
          </a>
        </div>
      </aside>
    </section>
  );
}
