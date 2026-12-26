'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { createCustomer } from '@/app/actions/data';
import { CustomerFields, readCustomerForm } from '@/components/CustomerForm';
import { ActionError } from '@/components/ui/ActionError';
import { Dialog } from '@/components/ui/Dialog';
import { useAction } from '@/lib/use-action';

export function AddCustomer() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { run, busy, error, setError } = useAction();

  return (
    <>
      <button type="button" onClick={() => { setError(''); setOpen(true); }} className="btn-primary">
        <Plus className="size-4" /> Add customer
      </button>
      {open && (
        <Dialog title="Add customer" onClose={() => setOpen(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const values = readCustomerForm(e.currentTarget);
              run(() => createCustomer(values), (id) => router.push(`/customers/${id}`));
            }}
            className="space-y-5"
          >
            <CustomerFields />
            <ActionError message={error} />
            <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Save customer'}</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
