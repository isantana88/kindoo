import { redirect } from 'next/navigation';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';
import {
  buildDefaultBarbers,
  buildDefaultServices,
  buildDefaultSlots,
  slugify,
  type BarberForm,
  type BookingManageDTO,
  type DashboardAlert,
  type DashboardBooking,
  type PublicShopDTO,
  type ServiceForm,
  type ShopDashboardDTO,
  type ShopPayload,
  type SlotForm,
} from '@/lib/kangoo';

type ShopRow = {
  id: string;
  name: string;
  slug: string;
  phone: string;
  address: string;
  logo_url: string | null;
};

type BarberRow = {
  id: string;
  name: string;
  specialty: string;
  is_primary: boolean;
};

type AppointmentRow = {
  id: string;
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
  manage_token: string;
  created_at: string;
  barbershop_id?: string;
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function readString(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function normalizeServices(input: unknown): ServiceForm[] {
  if (!Array.isArray(input)) return buildDefaultServices();
  const services = input
    .map((item) => {
      const record = item as Record<string, unknown>;
      return {
        id: readString(record.id),
        name: readString(record.name).trim(),
        price: Number(record.price || 0),
        duration_minutes: Number(record.duration_minutes || 0),
      };
    })
    .filter((item) => item.name && item.price > 0 && item.duration_minutes > 0);
  return services.length ? services : buildDefaultServices();
}

function normalizeSlots(input: unknown): SlotForm[] {
  if (!Array.isArray(input)) return buildDefaultSlots();
  const slots = input
    .map((item) => {
      const record = item as Record<string, unknown>;
      return {
        id: readString(record.id),
        time_label: readString(record.time_label).slice(0, 5),
        active: Boolean(record.active),
      };
    })
    .filter((item) => /^\d{2}:\d{2}$/.test(item.time_label));
  return slots.length ? slots : buildDefaultSlots();
}

function normalizeBarbers(input: unknown, shopName: string): BarberForm[] {
  if (!Array.isArray(input)) return buildDefaultBarbers(shopName);
  const barbers = input
    .map((item) => {
      const record = item as Record<string, unknown>;
      return {
        id: readString(record.id),
        name: readString(record.name).trim(),
        specialty: readString(record.specialty).trim() || 'Corte, barba e acabamento',
        is_primary: Boolean(record.is_primary),
      };
    })
    .filter((item) => item.name);
  return barbers.length ? barbers : buildDefaultBarbers(shopName);
}

export async function getCurrentUser() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect('/entrar');
  return user;
}

async function hydratePublicShop(shopId: string): Promise<PublicShopDTO | null> {
  const admin = createSupabaseAdminClient();
  const { data: shopData } = await admin.from('barbershops').select('id,name,slug,phone,address,logo_url').eq('id', shopId).maybeSingle();
  const shop = (shopData as ShopRow | null) ?? null;
  if (!shop) return null;

  const [servicesResult, slotsResult, barbersResult] = await Promise.all([
    admin.from('services').select('id,name,price,duration_minutes').eq('barbershop_id', shopId).order('position', { ascending: true }),
    admin.from('availability_slots').select('id,time_label,active').eq('barbershop_id', shopId).order('position', { ascending: true }),
    admin.from('barbers').select('id,name,specialty,is_primary').eq('barbershop_id', shopId).order('created_at', { ascending: true }),
  ]);

  const services = ((servicesResult.data as ServiceForm[] | null) ?? []).map((service) => ({
    id: service.id,
    name: service.name,
    price: Number(service.price),
    duration_minutes: Number(service.duration_minutes),
  }));

  const slots = ((slotsResult.data as SlotForm[] | null) ?? []).map((slot) => ({
    id: slot.id,
    time_label: slot.time_label,
    active: Boolean(slot.active),
  }));

  const barbers = ((barbersResult.data as BarberRow[] | null) ?? []).map((barber) => ({
    id: barber.id,
    name: barber.name,
    specialty: barber.specialty,
    is_primary: barber.is_primary,
  }));

  return {
    id: shop.id,
    name: shop.name,
    slug: shop.slug,
    phone: shop.phone,
    address: shop.address,
    logo_url: shop.logo_url,
    services,
    slots,
    barbers,
  };
}

export async function getShopForUser(userId: string) {
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from('barbershops').select('id').eq('owner_id', userId).maybeSingle();
  const shop = (data as { id: string } | null) ?? null;
  if (!shop) return null;
  return hydratePublicShop(shop.id);
}

export async function getDashboardForUser(userId: string): Promise<ShopDashboardDTO | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from('barbershops').select('id').eq('owner_id', userId).maybeSingle();
  const shop = (data as { id: string } | null) ?? null;
  if (!shop) return null;

  const publicShop = await hydratePublicShop(shop.id);
  if (!publicShop) return null;

  const currentDay = todayKey();
  const { data: bookingsData } = await admin
    .from('appointments')
    .select('id,customer_name,customer_phone,service_id,service_name,barber_id,barber_name,date_key,date_label,time_label,status,manage_token,created_at')
    .eq('barbershop_id', shop.id)
    .order('date_key', { ascending: true })
    .order('time_label', { ascending: true });

  const { data: alertsData } = await admin
    .from('booking_alerts')
    .select('id,message,read,created_at')
    .eq('barbershop_id', shop.id)
    .order('created_at', { ascending: false })
    .limit(8);

  const bookings = (bookingsData as AppointmentRow[] | null) ?? [];
  const alerts = (alertsData as DashboardAlert[] | null) ?? [];
  const confirmed = bookings.filter((item) => item.status === 'confirmed');
  const todayBookings = confirmed.filter((item) => item.date_key === currentDay);
  const upcomingBookings = confirmed.filter((item) => item.date_key >= currentDay).slice(0, 6);
  const busyTimes = new Set(todayBookings.map((item) => item.time_label));
  const freeSlotsToday = publicShop.slots.filter((slot) => slot.active && !busyTimes.has(slot.time_label));

  return {
    shop: publicShop,
    todayBookings: todayBookings as DashboardBooking[],
    upcomingBookings: upcomingBookings as DashboardBooking[],
    freeSlotsToday,
    alerts,
  };
}

export async function getPublicShopBySlug(slug: string) {
  const admin = createSupabaseAdminClient();
  const normalized = slugify(slug);
  const { data } = await admin.from('barbershops').select('id').eq('slug', normalized).maybeSingle();
  const shop = (data as { id: string } | null) ?? null;
  if (!shop) return null;
  return hydratePublicShop(shop.id);
}

export async function getReservedTimesForSlug(slug: string, dateKey: string) {
  const publicShop = await getPublicShopBySlug(slug);
  if (!publicShop) return [] as string[];
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from('appointments')
    .select('time_label')
    .eq('barbershop_id', publicShop.id)
    .eq('date_key', dateKey)
    .eq('status', 'confirmed');

  return ((data as Array<{ time_label: string }> | null) ?? []).map((item) => item.time_label);
}

export async function checkSlugAvailable(slug: string, ownerId?: string) {
  const admin = createSupabaseAdminClient();
  const normalized = slugify(slug);
  if (!normalized) return false;
  const { data } = await admin.from('barbershops').select('id,owner_id').eq('slug', normalized).maybeSingle();
  const shop = (data as { id: string; owner_id: string } | null) ?? null;
  if (!shop) return true;
  return ownerId ? shop.owner_id === ownerId : false;
}

export async function upsertShopForUser(userId: string, payload: ShopPayload) {
  const admin = createSupabaseAdminClient();
  const cleanName = payload.name.trim();
  const normalizedSlug = slugify(payload.slug || payload.name);
  const cleanPhone = payload.phone.trim();

  if (!cleanName || !normalizedSlug || !cleanPhone) {
    throw new Error('Nome, link e telefone são obrigatórios.');
  }

  const isAvailable = await checkSlugAvailable(normalizedSlug, userId);
  if (!isAvailable) throw new Error('Esse link já está em uso.');

  const services = normalizeServices(payload.services);
  const slots = normalizeSlots(payload.slots);
  const barbers = normalizeBarbers(payload.barbers, cleanName);

  const { data } = await admin.from('barbershops').select('id').eq('owner_id', userId).maybeSingle();
  const existing = (data as { id: string } | null) ?? null;
  let shopId = existing?.id;

  if (shopId) {
    const { error } = await admin
      .from('barbershops')
      .update({
        name: cleanName,
        slug: normalizedSlug,
        phone: cleanPhone,
        address: payload.address?.trim() || '',
        logo_url: payload.logo_url?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', shopId);
    if (error) throw error;
  } else {
    const { data: inserted, error } = await admin
      .from('barbershops')
      .insert({
        owner_id: userId,
        name: cleanName,
        slug: normalizedSlug,
        phone: cleanPhone,
        address: payload.address?.trim() || '',
        logo_url: payload.logo_url?.trim() || null,
      })
      .select('id')
      .single();
    if (error) throw error;
    shopId = (inserted as { id: string }).id;
  }

  await Promise.all([
    admin.from('services').delete().eq('barbershop_id', shopId),
    admin.from('availability_slots').delete().eq('barbershop_id', shopId),
    admin.from('barbers').delete().eq('barbershop_id', shopId),
  ]);

  const { error: serviceError } = await admin.from('services').insert(
    services.map((service, index) => ({
      barbershop_id: shopId,
      name: service.name,
      price: service.price,
      duration_minutes: service.duration_minutes,
      position: index,
    })),
  );
  if (serviceError) throw serviceError;

  const { error: slotError } = await admin.from('availability_slots').insert(
    slots.map((slot, index) => ({
      barbershop_id: shopId,
      time_label: slot.time_label,
      active: slot.active,
      position: index,
    })),
  );
  if (slotError) throw slotError;

  const { error: barberError } = await admin.from('barbers').insert(
    barbers.map((barber) => ({
      barbershop_id: shopId,
      name: barber.name,
      specialty: barber.specialty,
      is_primary: barber.is_primary,
    })),
  );
  if (barberError) throw barberError;

  return hydratePublicShop(shopId);
}

export async function createAppointmentForSlug(
  slug: string,
  input: {
    customer_name: string;
    customer_phone: string;
    service_id: string;
    barber_id: string;
    date_key: string;
    date_label: string;
    time_label: string;
  },
) {
  const admin = createSupabaseAdminClient();
  const publicShop = await getPublicShopBySlug(slug);
  if (!publicShop) throw new Error('Barbearia não encontrada.');

  const cleanName = input.customer_name.trim();
  const cleanPhone = input.customer_phone.replace(/\D/g, '');
  if (!cleanName || cleanPhone.length < 10) {
    throw new Error('Informe um telefone válido para confirmar.');
  }

  const service = publicShop.services.find((item) => item.id === input.service_id);
  const barber = publicShop.barbers.find((item) => item.id === input.barber_id);
  const slot = publicShop.slots.find((item) => item.time_label === input.time_label && item.active);
  if (!service || !barber || !slot) throw new Error('Seleção inválida.');

  const { data: collisionData } = await admin
    .from('appointments')
    .select('id')
    .eq('barbershop_id', publicShop.id)
    .eq('date_key', input.date_key)
    .eq('time_label', input.time_label)
    .eq('status', 'confirmed')
    .maybeSingle();
  const collision = (collisionData as { id: string } | null) ?? null;
  if (collision) throw new Error('Esse horário acabou de ser reservado.');

  const { data: customerData, error: customerError } = await admin
    .from('customers')
    .upsert(
      {
        barbershop_id: publicShop.id,
        name: cleanName,
        phone: cleanPhone,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'barbershop_id,phone' },
    )
    .select('id,name,phone')
    .single();
  if (customerError) throw customerError;
  const customer = customerData as { id: string; name: string; phone: string };

  const { data: appointmentData, error } = await admin
    .from('appointments')
    .insert({
      barbershop_id: publicShop.id,
      customer_id: customer.id,
      customer_name: customer.name,
      customer_phone: customer.phone,
      barber_id: barber.id,
      barber_name: barber.name,
      service_id: service.id,
      service_name: service.name,
      date_key: input.date_key,
      date_label: input.date_label,
      time_label: input.time_label,
      status: 'confirmed',
    })
    .select('manage_token')
    .single();
  if (error) throw error;

  return { token: (appointmentData as { manage_token: string }).manage_token };
}

export async function getBookingByToken(token: string): Promise<BookingManageDTO | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from('appointments')
    .select('id,manage_token,customer_name,customer_phone,service_id,service_name,barber_id,barber_name,date_key,date_label,time_label,status,barbershop_id')
    .eq('manage_token', token)
    .maybeSingle();
  const booking = (data as AppointmentRow | null) ?? null;
  if (!booking || !booking.barbershop_id) return null;
  const shop = await hydratePublicShop(booking.barbershop_id);
  if (!shop) return null;

  return {
    id: booking.id,
    token: booking.manage_token,
    customer_name: booking.customer_name,
    customer_phone: booking.customer_phone,
    service_id: booking.service_id,
    service_name: booking.service_name,
    barber_id: booking.barber_id,
    barber_name: booking.barber_name,
    date_key: booking.date_key,
    date_label: booking.date_label,
    time_label: booking.time_label,
    status: booking.status,
    shop,
  };
}

export async function updateBookingByToken(
  token: string,
  payload: { action: 'cancel' } | { action: 'delay'; minutes?: number } | { action: 'reschedule'; date_key: string; date_label: string; time_label: string },
) {
  const admin = createSupabaseAdminClient();
  const booking = await getBookingByToken(token);
  if (!booking) throw new Error('Agendamento não encontrado.');

  if (payload.action === 'cancel') {
    const { error } = await admin.from('appointments').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', booking.id);
    if (error) throw error;
    return { ok: true };
  }

  if (payload.action === 'delay') {
    const minutes = payload.minutes && payload.minutes > 0 ? payload.minutes : 10;
    const { error } = await admin.from('booking_alerts').insert({
      barbershop_id: booking.shop.id,
      appointment_id: booking.id,
      kind: 'delay',
      message: `${booking.customer_name} avisou: estou chegando em ${minutes} minutos.`,
      read: false,
    });
    if (error) throw error;
    return { ok: true };
  }

  const { data: collisionData } = await admin
    .from('appointments')
    .select('id')
    .eq('barbershop_id', booking.shop.id)
    .eq('date_key', payload.date_key)
    .eq('time_label', payload.time_label)
    .eq('status', 'confirmed')
    .neq('id', booking.id)
    .maybeSingle();
  const collision = (collisionData as { id: string } | null) ?? null;
  if (collision) throw new Error('Esse horário não está mais livre.');

  const { error } = await admin
    .from('appointments')
    .update({
      date_key: payload.date_key,
      date_label: payload.date_label,
      time_label: payload.time_label,
      status: 'confirmed',
      updated_at: new Date().toISOString(),
    })
    .eq('id', booking.id);
  if (error) throw error;

  return { ok: true };
}
