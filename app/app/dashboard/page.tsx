import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DashboardView } from '@/components/mvp/dashboard-view';
import { getDashboardForUser, requireUser } from '@/lib/server/kangoo';

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboardForUser(user.id);

  if (!data) redirect('/app/onboarding');

  return (
    <main className="page">
      <div className="container">
        <header className="topbar">
          <Link href="/app/dashboard" className="brand">
            <span className="brand-mark">K</span>
            <span>Kangoo</span>
          </Link>
        </header>
        <DashboardView data={data} />
      </div>
    </main>
  );
}
