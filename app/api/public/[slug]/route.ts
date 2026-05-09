import { NextRequest, NextResponse } from 'next/server';
import { getPublicShopBySlug, getReservedTimesForSlug } from '@/lib/server/kangoo';

export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const shop = await getPublicShopBySlug(slug);
    if (!shop) {
      return NextResponse.json({ error: 'Barbearia não encontrada.' }, { status: 404 });
    }
    const dateKey = request.nextUrl.searchParams.get('dateKey');
    const reservedTimes = dateKey ? await getReservedTimesForSlug(slug, dateKey) : [];
    return NextResponse.json({ shop, reservedTimes });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Erro ao carregar a agenda pública.' }, { status: 400 });
  }
}
