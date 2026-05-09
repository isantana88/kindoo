import { NextResponse } from 'next/server';
import { getShopForUser, requireUser, upsertShopForUser } from '@/lib/server/kangoo';

export async function GET() {
  try {
    const user = await requireUser();
    const shop = await getShopForUser(user.id);
    return NextResponse.json({ shop });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Erro ao carregar a agenda.' }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const payload = await request.json();
    const shop = await upsertShopForUser(user.id, payload);
    return NextResponse.json({ shop });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Erro ao salvar a agenda.' }, { status: 400 });
  }
}
