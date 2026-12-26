'use client';

import { useState } from 'react';
import { uploadImage } from '@/app/actions/data';
import { Photo } from '@/components/ui/Photo';
import { unwrap } from '@/lib/result';

export function ImageField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return setError('The photo must be smaller than 4 MB');
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.set('file', file);
      onChange(unwrap(await uploadImage(form)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="label">Photo</span>
      <div className="flex items-center gap-4">
        { }
        {value ? <div className="relative size-20 overflow-hidden rounded-md bg-slate-100"><Photo src={value} sizes="80px" /></div> : (
          <div className="grid size-20 place-items-center rounded-md bg-slate-100 text-sm text-slate-500">None</div>
        )}
        <div className="flex flex-wrap gap-2">
          <label className={`btn cursor-pointer focus-within:outline-3 focus-within:outline-haldi ${busy ? 'opacity-50' : ''}`}>
            {busy ? 'Uploading…' : value ? 'Change photo' : 'Upload photo'}
            <input
              type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="sr-only"
              onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }}
            />
          </label>
          {value && <button type="button" onClick={() => onChange('')} className="btn">Remove</button>}
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
