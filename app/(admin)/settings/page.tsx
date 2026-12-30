import { AdminHeader } from '@/components/layout/AdminHeader';
import { OrderAlerts } from '@/components/OrderAlerts';
import { PickupForm } from '@/components/PickupForm';
import { SettingsForm } from '@/components/SettingsForm';
import { ErrorNotice } from '@/components/ui/parts';
import { getAlerts, getPickupAddress, getStoreSettings } from '@/lib/data';

export default async function SettingsPage() {
  const [result, pickup, alerts] = await Promise.all([getStoreSettings(), getPickupAddress(), getAlerts()]);
  return (
    <>
      <AdminHeader title="Store settings" subtitle="Changes reach the website within about a minute." />
      {result.ok ? (
        <div className="space-y-6 px-5 py-4 md:px-8">
          {alerts.ok ? <OrderAlerts {...alerts.data} /> : <ErrorNotice message={alerts.error} />}
          <SettingsForm settings={result.data} />
          {pickup.ok ? <PickupForm pickup={pickup.data} /> : <ErrorNotice message={pickup.error} />}
        </div>
      ) : (
        <ErrorNotice message={result.error} />
      )}
    </>
  );
}
