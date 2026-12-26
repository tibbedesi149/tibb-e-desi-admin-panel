'use client';

import { useState } from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone, TriangleAlert, Truck } from 'lucide-react';
import { updateStoreSettings } from '@/app/actions/data';
import { ActionError } from '@/components/ui/ActionError';
import { rupees } from '@/lib/format';
import type { StoreSettings } from '@/lib/types';
import { useAction } from '@/lib/use-action';

type Delivery = 'free' | 'fee' | 'above';

const DELIVERY: { value: Delivery; label: string; detail: string }[] = [
  { value: 'free', label: 'Always free', detail: 'Customers never pay for delivery.' },
  { value: 'fee', label: 'A fee on every order', detail: 'The same amount each time.' },
  { value: 'above', label: 'Free on bigger orders', detail: 'Smaller orders pay the fee.' },
];

const start = (s: StoreSettings) => ({
  phone: s.phone ?? '', whatsapp: s.whatsapp ?? '', email: s.email ?? '', address: s.address ?? '', hours: s.hours ?? '',
  delivery: (Number(s.shipping_fee) === 0 ? 'free' : Number(s.free_shipping_above) === 0 ? 'fee' : 'above') as Delivery,
  fee: Number(s.shipping_fee) ? String(Number(s.shipping_fee)) : '',
  above: Number(s.free_shipping_above) ? String(Number(s.free_shipping_above)) : '',
});

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const { run, busy, error } = useAction();
  const [values, setValues] = useState(() => start(settings));
  const [saved, setSaved] = useState(values);
  const changed = JSON.stringify(values) !== JSON.stringify(saved);

  const field = (name: 'phone' | 'whatsapp' | 'email' | 'address' | 'hours' | 'fee' | 'above') => ({
    id: name, name, value: values[name], className: 'field',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues({ ...values, [name]: e.target.value }),
  });

  const deliveryLine =
    values.delivery === 'free'
      ? 'Free delivery on every order'
      : `Delivery ${rupees(Number(values.fee))}${values.delivery === 'above' ? `, free on orders of ${rupees(Number(values.above))} or more` : ''}`;
  const contacts = [
    { icon: Phone, label: 'Phone', value: values.phone },
    { icon: MessageCircle, label: 'WhatsApp', value: values.whatsapp },
    { icon: Mail, label: 'Email', value: values.email },
    { icon: MapPin, label: 'Address', value: values.address },
    { icon: Clock, label: 'Hours', value: values.hours },
  ].filter((c) => c.value.trim());

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => updateStoreSettings({
            phone: values.phone, whatsapp: values.whatsapp, email: values.email, address: values.address, hours: values.hours,
            shipping_fee: values.delivery === 'free' ? 0 : Number(values.fee),
            free_shipping_above: values.delivery === 'above' ? Number(values.above) : 0,
          }),
          () => setSaved(values),
        );
      }}
      className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]"
    >
      <div className="space-y-6">
        <section aria-labelledby="contact" className="card p-5 md:p-6">
          <h2 id="contact" className="text-xl font-bold">How customers reach you</h2>
          <p className="text-slate-500">Leave a box empty to hide it on the website.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="phone" className="label">Phone</label>
              <input type="tel" maxLength={30} {...field('phone')} />
            </div>
            <div>
              <label htmlFor="whatsapp" className="label">WhatsApp</label>
              <input type="tel" maxLength={30} {...field('whatsapp')} />
            </div>
            <div>
              <label htmlFor="email" className="label">Email</label>
              <input type="email" maxLength={200} {...field('email')} />
            </div>
            <div>
              <label htmlFor="hours" className="label">Opening hours</label>
              <input maxLength={120} {...field('hours')} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="address" className="label">Address</label>
              <textarea rows={2} maxLength={500} {...field('address')} />
            </div>
          </div>
        </section>

        <fieldset className="card p-5 md:p-6">
          <legend className="sr-only">Delivery charge</legend>
          <h2 aria-hidden="true" className="text-xl font-bold">Delivery charge</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {DELIVERY.map((d) => (
              <label
                key={d.value}
                className="flex cursor-pointer gap-3 rounded-lg border border-slate-300 p-4 has-checked:border-emerald-600 has-checked:bg-emerald-50 has-focus-visible:outline-3 has-focus-visible:outline-haldi"
              >
                <input
                  type="radio" name="delivery" value={d.value} checked={values.delivery === d.value}
                  onChange={() => setValues({ ...values, delivery: d.value })}
                  className="mt-0.5 size-5 shrink-0 accent-emerald-600"
                />
                <span><strong className="block leading-snug">{d.label}</strong><span className="text-slate-600">{d.detail}</span></span>
              </label>
            ))}
          </div>
          {values.delivery !== 'free' && (
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="fee" className="label">Delivery fee, ₹</label>
                <input type="number" min={1} step="any" required {...field('fee')} />
              </div>
              {values.delivery === 'above' && (
                <div>
                  <label htmlFor="above" className="label">Free on orders of, ₹</label>
                  <input type="number" min={1} step="any" required {...field('above')} />
                </div>
              )}
            </div>
          )}
        </fieldset>
      </div>

      <div className="space-y-5 xl:sticky xl:top-6">
        <section aria-labelledby="preview" className="panel overflow-hidden">
          <p className="flex items-center justify-center gap-2 bg-haldi px-4 py-2 text-center font-semibold text-velvet">
            <Truck className="size-4 shrink-0" /> {deliveryLine}
          </p>
          <div className="p-6">
            <h2 id="preview" className="font-bold tracking-tight text-2xl">What customers see</h2>
            {contacts.length === 0 ? (
              <p className="mt-3 text-slate-500">No contact details yet.</p>
            ) : (
              <dl className="mt-4 space-y-4">
                {contacts.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex gap-3">
                    <Icon aria-hidden="true" className="mt-1 size-5 shrink-0 text-emerald-700" />
                    <div className="min-w-0">
                      <dt className="text-sm text-slate-500">{label}</dt>
                      <dd className="whitespace-pre-line break-words">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
        {!values.phone.trim() && !values.whatsapp.trim() && (
          <p className="flex gap-3 rounded-xl border border-haldi bg-amber-50 p-4">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-800" />
            Customers cannot call or message you yet. Add a phone or WhatsApp number.
          </p>
        )}
        <ActionError message={error} />
        <button disabled={busy || !changed} className="btn-primary min-h-12 w-full text-base">
          {busy ? 'Saving…' : 'Save settings'}
        </button>
        <p role="status" className="text-center text-slate-600">{changed ? 'You have changes that are not saved.' : 'Everything is saved.'}</p>
      </div>
    </form>
  );
}
