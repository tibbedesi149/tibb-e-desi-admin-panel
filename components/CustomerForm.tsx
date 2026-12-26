'use client';

import type { CustomerSummary } from '@/lib/types';

export function readCustomerForm(form: HTMLFormElement): Partial<CustomerSummary> {
  const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
  return {
    name: f.name, phone: f.phone, email: f.email, address: f.address, city: f.city, state: f.state,
    postal_code: f.postal_code, follow_up_on: f.follow_up_on, tags: f.tags.split(','),
  };
}

export function CustomerFields({ customer: c }: { customer?: CustomerSummary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="c-name" className="label">Name</label>
        <input id="c-name" name="name" required maxLength={120} defaultValue={c?.name} className="field" />
      </div>
      <div>
        <label htmlFor="c-phone" className="label">Mobile number</label>
        <input id="c-phone" name="phone" type="tel" required maxLength={20} defaultValue={c?.phone} className="field" />
      </div>
      <div>
        <label htmlFor="c-email" className="label">Email</label>
        <input id="c-email" name="email" type="email" maxLength={200} defaultValue={c?.email ?? ''} className="field" />
      </div>
      <div>
        <label htmlFor="c-follow" className="label">Follow up on</label>
        <input id="c-follow" name="follow_up_on" type="date" defaultValue={c?.follow_up_on ?? ''} className="field" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-address" className="label">Address</label>
        <textarea id="c-address" name="address" rows={2} maxLength={500} defaultValue={c?.address ?? ''} className="field" />
      </div>
      <div>
        <label htmlFor="c-city" className="label">City</label>
        <input id="c-city" name="city" maxLength={100} defaultValue={c?.city ?? ''} className="field" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="c-state" className="label">State</label>
          <input id="c-state" name="state" maxLength={100} defaultValue={c?.state ?? ''} className="field" />
        </div>
        <div>
          <label htmlFor="c-pin" className="label">PIN</label>
          <input id="c-pin" name="postal_code" inputMode="numeric" maxLength={6} defaultValue={c?.postal_code ?? ''} className="field" />
        </div>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-tags" className="label">Tags, separated by commas</label>
        <input id="c-tags" name="tags" maxLength={300} defaultValue={c?.tags.join(', ')} placeholder="regular, speaks Urdu" className="field" />
      </div>
    </div>
  );
}
