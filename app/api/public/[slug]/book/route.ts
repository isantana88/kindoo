import { NextResponse } from 'next/server';
import { createAppointmentForSlug } from '@/lib/server/kangoo';

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const payload = await request.json();
    const result = await createAppointmentForSlug(slug, payload);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Erro ao criar o agendamento.' }, { status: 400 });
  }
}
