import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { FreshData } from '@/components/FreshData';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { isAdmin } from '@/lib/auth';
import { getMenuCounts } from '@/lib/data';
import { SITE } from '@/lib/site';

async function Sidebar() {
  const counts = await getMenuCounts();
  return <AdminSidebar site={SITE} counts={counts.ok ? counts.data : {}} />;
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect('/login');

  return (
    <>
      <FreshData />
      {/* The menu appears at once and its numbers follow. */}
      <Suspense fallback={<AdminSidebar site={SITE} counts={{}} />}>
        <Sidebar />
      </Suspense>
      <main className="min-w-0 pb-24 lg:pb-8 lg:pl-64 print:p-0">{children}</main>
    </>
  );
}
