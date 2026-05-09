import { NextResponse } from 'next/server';
import { getBookingByToken, updateBookingByToken } from '@/lib/server/kangoo';

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    const booking = await getBookingByToken(token);
    if (!booking) {
      return NextResponse.json({ error: 'Agendamento não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ booking });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Erro ao carregar o agendamento.' }, { status: 400 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    const payload = await request.json();
    await updateBookingByToken(token, payload);
    const booking = await getBookingByToken(token);
    return NextResponse.json({ ok: true, booking });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Erro ao atualizar o agendamento.' }, { status: 400 });
  }
}
