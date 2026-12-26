import { AdminHeader } from '@/components/layout/AdminHeader';
import { SettingsForm } from '@/components/SettingsForm';
import { ErrorNotice } from '@/components/ui/parts';
import { getStoreSettings } from '@/lib/data';

export default async function SettingsPage() {
  const result = await getStoreSettings();
  return (
    <>
      <AdminHeader title="Store settings" subtitle="Changes reach the website within about a minute." />
      {result.ok ? (
        <div className="px-5 py-4 md:px-8"><SettingsForm settings={result.data} /></div>
      ) : (
        <ErrorNotice message={result.error} />
      )}
    </>
  );
}
