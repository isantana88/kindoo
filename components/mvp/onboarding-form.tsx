'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { buildDefaultServices, buildDefaultSlots, buildDefaultBarbers, formatMoney, getPublicLink, slugify, type PublicShopDTO, type ServiceForm, type SlotForm } from '@/lib/kangoo';

type OnboardingFormProps = {
  initialShop: PublicShopDTO | null;
  userName: string;
};

export function OnboardingForm({ initialShop, userName }: OnboardingFormProps) {
  const [name, setName] = useState(initialShop?.name ?? '');
  const [slug, setSlug] = useState(initialShop?.slug ?? '');
  const [phone, setPhone] = useState(initialShop?.phone ?? '');
  const [services, setServices] = useState<ServiceForm[]>(initialShop?.services?.length ? initialShop.services : buildDefaultServices());
  const [slots, setSlots] = useState<SlotForm[]>(initialShop?.slots?.length ? initialShop.slots : buildDefaultSlots());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(initialShop ? '' : '');
  const [doneLink, setDoneLink] = useState(initialShop ? getPublicLink(initialShop.slug) : '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialShop?.slug));

  const ownerBarber = useMemo(() => buildDefaultBarbers(userName || name || 'Barbearia')[0], [name, userName]);
  const publicLink = useMemo(() => getPublicLink(slug || 'sua-barbearia'), [slug]);

  function updateService(index: number, patch: Partial<ServiceForm>) {
    setServices((current) => current.map((service, serviceIndex) => (serviceIndex === index ? { ...service, ...patch } : service)));
  }

  function addService() {
    setServices((current) => [...current, { name: 'Novo serviço', price: 30, duration_minutes: 30 }]);
  }

  function removeService(index: number) {
    setServices((current) => current.filter((_, serviceIndex) => serviceIndex !== index));
  }

  function toggleSlot(timeLabel: string) {
    setSlots((current) => current.map((slot) => (slot.time_label === timeLabel ? { ...slot, active: !slot.active } : slot)));
  }

  async function copyLink(value = doneLink || publicLink) {
    await navigator.clipboard.writeText(value);
    setSuccess('Link copiado com sucesso.');
  }

  async function shareWhatsApp(value = doneLink || publicLink) {
    const text = encodeURIComponent(`Minha agenda Kangoo já está pronta: ${value}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  async function saveShop() {
    const cleanName = name.trim();
    const cleanSlug = slugify(slug || cleanName);
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanSlug || !cleanPhone) {
      setError('Preencha nome da barbearia, link e telefone.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const slugResponse = await fetch(`/api/shop/check-slug?slug=${encodeURIComponent(cleanSlug)}`);
      const slugJson = await slugResponse.json();
      if (!slugResponse.ok || !slugJson.available) {
        throw new Error(slugJson.error || 'Esse link já está em uso.');
      }

      const response = await fetch('/api/shop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          slug: cleanSlug,
          phone: cleanPhone,
          address: '',
          logo_url: '',
          services,
          slots,
          barbers: [ownerBarber],
        }),
      });

      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Não foi possível salvar agora.');

      const link = getPublicLink(json.shop.slug);
      setDoneLink(link);
      setSlug(json.shop.slug);
      setSuccess('Sua agenda já está pronta.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar agora.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="two-col">
      <article className="card">
        <span className="kicker">Cadastro rápido</span>
        <h1 className="section-title">Monte sua agenda em poucos toques.</h1>
        <p className="section-copy">Só o essencial: nome, telefone, serviços e horários disponíveis.</p>

        <div className="field-grid">
          <div className="field">
            <label htmlFor="name">Nome da barbearia</label>
            <input
              id="name"
              className="input"
              value={name}
              onChange={(event) => {
                const nextName = event.target.value;
                setName(nextName);
                if (!slugTouched) setSlug(slugify(nextName));
              }}
              placeholder="Ex.: Jhow Barber"
            />
          </div>

          <div className="field">
            <label htmlFor="slug">Link personalizado</label>
            <input
              id="slug"
              className="input"
              value={slug}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(slugify(event.target.value));
              }}
              placeholder="jhowbarber"
            />
            <span className="muted">Preview: {publicLink}</span>
          </div>

          <div className="field">
            <label htmlFor="phone">Telefone / WhatsApp</label>
            <input id="phone" className="input" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="(11) 99999-9999" />
          </div>

          <div className="field">
            <span className="fieldset-title">Serviços</span>
            <div className="service-list">
              {services.map((service, index) => (
                <div className="service-row" key={`${service.name}-${index}`}>
                  <input value={service.name} onChange={(event) => updateService(index, { name: event.target.value })} placeholder="Nome" />
                  <input
                    value={service.price}
                    onChange={(event) => updateService(index, { price: Number(event.target.value || 0) })}
                    placeholder="Preço"
                    inputMode="decimal"
                  />
                  <input
                    value={service.duration_minutes}
                    onChange={(event) => updateService(index, { duration_minutes: Number(event.target.value || 0) })}
                    placeholder="Min"
                    inputMode="numeric"
                  />
                  <button type="button" className="icon-btn" onClick={() => removeService(index)} disabled={services.length === 1}>
                    −
                  </button>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-secondary" onClick={addService}>
              + Novo serviço
            </button>
          </div>

          <div className="field">
            <span className="fieldset-title">Horários disponíveis</span>
            <div className="choice-grid">
              {slots.map((slot) => (
                <button
                  type="button"
                  key={slot.time_label}
                  className={`slot-pill ${slot.active ? 'active' : 'inactive'}`}
                  onClick={() => toggleSlot(slot.time_label)}
                >
                  {slot.time_label}
                </button>
              ))}
            </div>
          </div>

          {error ? <div className="notice error">{error}</div> : null}
          {success ? <div className="notice success">{success}</div> : null}

          <div className="row-actions">
            <button type="button" className="btn btn-primary" onClick={saveShop} disabled={loading}>
              {loading ? 'Salvando...' : 'Gerar meu link'}
            </button>
            <Link href="/app/dashboard" className="btn btn-secondary">
              Ir para dashboard
            </Link>
          </div>
        </div>
      </article>

      <aside className="panel">
        <span className="kicker">Resumo</span>
        <h2 className="panel-title">Seu MVP pronto para uso imediato</h2>
        <div className="list-stack">
          <div className="list-row">
            <span>Barbeiro principal</span>
            <strong>{ownerBarber.name}</strong>
          </div>
          <div className="list-row">
            <span>Serviços ativos</span>
            <strong>{services.length}</strong>
          </div>
          <div className="list-row">
            <span>Slots ativos</span>
            <strong>{slots.filter((slot) => slot.active).length}</strong>
          </div>
          <div className="list-row">
            <span>Ticket exemplo</span>
            <strong>{formatMoney(services[0]?.price || 0)}</strong>
          </div>
        </div>

        <div className="success-card" style={{ marginTop: 16 }}>
          <strong style={{ display: 'block', marginBottom: 8 }}>Link da agenda</strong>
          <div className="booking-summary">{doneLink || publicLink}</div>
          <div className="grid-actions" style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-secondary" onClick={() => copyLink()}>
              Copiar link
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => shareWhatsApp()}>
              Compartilhar no WhatsApp
            </button>
            <a href={doneLink || publicLink} className="btn btn-dark" target="_blank" rel="noreferrer">
              Ver página pública
            </a>
          </div>
        </div>
      </aside>
    </section>
  );
}
