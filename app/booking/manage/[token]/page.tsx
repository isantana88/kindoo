import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ManageBookingView } from '@/components/mvp/manage-booking-view';
import { getBookingByToken } from '@/lib/server/kangoo';

export default async function ManageBookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const booking = await getBookingByToken(token);
  if (!booking) notFound();

  return (
    <main className="page">
      <div className="container">
        <header className="topbar">
          <Link href={`/${booking.shop.slug}`} className="brand">
            <span className="brand-mark">K</span>
            <span>Kangoo</span>
          </Link>
        </header>
        <ManageBookingView initialBooking={booking} />
      </div>
    </main>
  );
}
