'use client';

import { useState } from 'react';
import { savePickupAddress } from '@/app/actions/courier';
import { ActionError } from '@/components/ui/ActionError';
import type { PickupAddress } from '@/lib/shadowfax';
import { useAction } from '@/lib/use-action';

export function PickupForm({ pickup }: { pickup: PickupAddress | null }) {
  const { run, busy, error } = useAction();
  const [saved, setSaved] = useState(false);
  return (
    <form
      id="pickup"
      aria-labelledby="pickup-title"
      onChange={() => setSaved(false)}
      onSubmit={(e) => {
        e.preventDefault();
        const values = Object.fromEntries(new FormData(e.currentTarget)) as unknown as PickupAddress;
        run(() => savePickupAddress(values), () => setSaved(true));
      }}
      className="card scroll-mt-6 p-5 md:p-6"
    >
      <h2 id="pickup-title" className="text-xl font-bold">Where the courier collects parcels</h2>
      <p className="text-slate-500">Used for Shadowfax pickups and for parcels that come back. Not shown on the website.</p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="pickup-name" className="label">Name to ask for</label>
          <input id="pickup-name" name="name" required maxLength={100} defaultValue={pickup?.name} className="field" />
        </div>
        <div>
          <label htmlFor="pickup-phone" className="label">Mobile number</label>
          <input id="pickup-phone" name="phone" type="tel" required maxLength={20} defaultValue={pickup?.phone} className="field" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="pickup-address" className="label">House, street and landmark</label>
          <textarea id="pickup-address" name="address" required rows={2} maxLength={500} defaultValue={pickup?.address} className="field" />
        </div>
        <div>
          <label htmlFor="pickup-city" className="label">City or town</label>
          <input id="pickup-city" name="city" required maxLength={50} defaultValue={pickup?.city} className="field" />
        </div>
        <div>
          <label htmlFor="pickup-pin" className="label">PIN code</label>
          <input
            id="pickup-pin" name="postal_code" required inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}"
            title="A 6-digit PIN code" defaultValue={pickup?.postal_code} className="field"
          />
        </div>
      </div>
      <div className="mt-5 space-y-3">
        <ActionError message={error} />
        <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Save pickup address'}</button>
        <p role="status" className="text-slate-600">{saved ? 'Saved.' : ''}</p>
      </div>
    </form>
  );
}
