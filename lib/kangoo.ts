import { siteConfig } from '@/lib/site';

export type ServiceForm = {
  id?: string;
  name: string;
  price: number;
  duration_minutes: number;
};

export type SlotForm = {
  id?: string;
  time_label: string;
  active: boolean;
};

export type BarberForm = {
  id?: string;
  name: string;
  specialty: string;
  is_primary: boolean;
};

export type ShopPayload = {
  name: string;
  slug: string;
  phone: string;
  address: string;
  logo_url?: string;
  services: ServiceForm[];
  slots: SlotForm[];
  barbers: BarberForm[];
};

export type PublicShopDTO = {
  id: string;
  name: string;
  slug: string;
  phone: string;
  address: string;
  logo_url: string | null;
  services: ServiceForm[];
  slots: SlotForm[];
  barbers: BarberForm[];
};

export type DashboardBooking = {
  id: string;
  customer_name: string;
  customer_phone: string;
  service_name: string;
  barber_name: string;
  date_key: string;
  time_label: string;
  status: 'confirmed' | 'cancelled';
  manage_token: string;
  created_at: string;
};

export type DashboardAlert = {
  id: string;
  message: string;
  read: boolean;
  created_at: string;
};

export type ShopDashboardDTO = {
  shop: PublicShopDTO;
  todayBookings: DashboardBooking[];
  upcomingBookings: DashboardBooking[];
  freeSlotsToday: SlotForm[];
  alerts: DashboardAlert[];
};

export type BookingManageDTO = {
  id: string;
  token: string;
  customer_name: string;
  customer_phone: string;
  service_id: string;
  service_name: string;
  barber_id: string;
  barber_name: string;
  date_key: string;
  date_label: string;
  time_label: string;
  status: 'confirmed' | 'cancelled';
  shop: PublicShopDTO;
};

export type DateChoice = {
  id: string;
  label: string;
  shortLabel: string;
  dateKey: string;
};

export function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 36);
}

export function onlyDigits(value: string) {
  return value.replace(/\D/g, '');
}

export function formatPhoneHref(phone: string) {
  return `https://wa.me/${onlyDigits(phone)}`;
}

export function getPublicLink(slug: string) {
  return `${siteConfig.url}/${slug}`;
}

export function buildDefaultServices(): ServiceForm[] {
  return [
    { name: 'Corte', price: 35, duration_minutes: 35 },
    { name: 'Barba', price: 25, duration_minutes: 25 },
    { name: 'Corte + Barba', price: 55, duration_minutes: 60 },
    { name: 'Sobrancelha', price: 15, duration_minutes: 15 },
    { name: 'Pigmentação', price: 40, duration_minutes: 30 },
  ];
}

export function buildDefaultSlots(): SlotForm[] {
  return ['09:00', '09:30', '10:00', '10:30', '11:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '17:00'].map(
    (time) => ({
      time_label: time,
      active: ['09:00', '09:30', '10:00', '10:30', '14:00', '14:30', '15:00', '15:30', '16:00'].includes(time),
    }),
  );
}

export function buildDefaultBarbers(shopName = 'Barbearia do Igor'): BarberForm[] {
  const ownerName = shopName
    .replace(/barbearia/gi, '')
    .replace(/studio/gi, '')
    .trim()
    .split(' ')
    .filter(Boolean)[0] || 'Igor';

  return [{ name: ownerName, specialty: 'Corte, barba e acabamento', is_primary: true }];
}

function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function capitalize(value: string) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

export function getDateChoices(): DateChoice[] {
  const formatter = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  return Array.from({ length: 7 }).map((_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    const dateKey = toDateKey(date);
    if (index === 0) return { id: 'today', label: 'Hoje', shortLabel: 'Hoje', dateKey };
    if (index === 1) return { id: 'tomorrow', label: 'Amanhã', shortLabel: 'Amanhã', dateKey };
    return {
      id: `day_${index}`,
      label: capitalize(formatter.format(date).replace('.', '')),
      shortLabel: formatter.format(date).replace('.', ''),
      dateKey,
    };
  });
}

export function emptyShopPayload(name = 'Barbearia do Igor'): ShopPayload {
  return {
    name,
    slug: slugify(name) || 'barbearia-do-igor',
    phone: siteConfig.phoneLabel,
    address: 'Rua exemplo, 123 • São Paulo',
    logo_url: '',
    services: buildDefaultServices(),
    slots: buildDefaultSlots(),
    barbers: buildDefaultBarbers(name),
  };
}

export function formatMoney(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
