import { TriangleAlert } from 'lucide-react';
import { AddCoupon, CouponCard } from '@/components/CouponControls';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { Empty, ErrorNotice } from '@/components/ui/parts';
import { getCoupons } from '@/lib/data';
import { couponState } from '@/lib/format';
import { WELCOME_CODE } from '@/lib/site';

export default async function CouponsPage() {
  const result = await getCoupons();
  if (!result.ok) {
    return (
      <>
        <AdminHeader title="Coupons" />
        <ErrorNotice message={result.error} />
      </>
    );
  }
  const coupons = result.data;
  const welcome = coupons.find((c) => c.code === WELCOME_CODE);
  const welcomeWorks = welcome && couponState(welcome) === 'on';

  return (
    <>
      <AdminHeader title="Coupons" subtitle="Codes customers can enter at checkout." action={<AddCoupon />} />
      <div className="space-y-5 px-5 py-4 md:px-8">
        {!welcomeWorks && (
          <p className="flex gap-3 rounded-xl border border-haldi bg-amber-50 p-4">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-800" />
            <span>
              The website promises {WELCOME_CODE} to everyone who joins the mailing list, but it is not working.{' '}
              {welcome ? 'Switch it on below.' : 'Create it with the New coupon button.'}
            </span>
          </p>
        )}
        {coupons.length === 0 ? (
          <div className="card"><Empty>No coupons yet.</Empty></div>
        ) : (
          <ul className="grid gap-5 lg:grid-cols-2">
            {coupons.map((c) => <CouponCard key={c.code} coupon={c} />)}
          </ul>
        )}
      </div>
    </>
  );
}
