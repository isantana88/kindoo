import Link from 'next/link';
import { OnboardingForm } from '@/components/mvp/onboarding-form';
import { getShopForUser, requireUser } from '@/lib/server/kangoo';

export default async function OnboardingPage() {
  const user = await requireUser();
  const shop = await getShopForUser(user.id);
  const userName = String(user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'Barbeiro');

  return (
    <main className="page">
      <div className="container">
        <header className="topbar">
          <Link href="/app/dashboard" className="brand">
            <span className="brand-mark">K</span>
            <span>Kangoo</span>
          </Link>
        </header>
        <OnboardingForm initialShop={shop} userName={userName} />
      </div>
    </main>
  );
}
