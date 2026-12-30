'use client';

import { useEffect, useState } from 'react';
import { addAlertDevice, removeAlertDevice, removeAllAlertDevices, sendTestAlert } from '@/app/actions/alerts';
import { ActionError } from '@/components/ui/ActionError';
import { useAction } from '@/lib/use-action';

type Support = 'checking' | 'yes' | 'app' | 'iphone' | 'no';

function checkSupport(): Support {
  if (window.TibbApp) return 'app';
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'yes';
  return /iPhone|iPad/.test(navigator.userAgent) ? 'iphone' : 'no';
}

const HELP: Partial<Record<Support, string>> = {
  app: 'The Tibb Admin app cannot show alerts. On this phone, open Chrome, go to admin.tibbedesi.com, sign in, and turn alerts on in Store settings there. You can keep using the app for everything else.',
  iphone: 'On an iPhone, open this page in Safari, tap Share, then Add to Home Screen. Open the new icon, sign in, and turn alerts on here.',
  no: 'This browser cannot show alerts. Use Chrome.',
};

/** Asks the browser for permission and for the address alerts are sent to. */
async function subscribe(publicKey: string) {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Alerts are blocked for this site. Allow notifications for it in your browser settings, then try again.');
  }
  await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
  const { pushManager } = await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const ask = () => Promise.race([
    pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Too slow')), 15_000)),
  ]);
  // A browser's first try sometimes hangs, and asking again works.
  const subscription = await ask().catch(ask).catch((e) => {
    console.error('Could not turn on alerts:', e);
    throw new Error('This browser could not turn alerts on. Check your internet and try again in a minute.');
  });
  const { endpoint, keys } = subscription.toJSON();
  return { endpoint: endpoint!, p256dh: keys!.p256dh, auth: keys!.auth };
}

export function OrderAlerts({ publicKey, endpoints }: { publicKey: string; endpoints: string[] }) {
  const { run, busy, error } = useAction();
  const [support, setSupport] = useState<Support>('checking');
  const [endpoint, setEndpoint] = useState('');
  const [note, setNote] = useState('');
  const on = endpoints.includes(endpoint);
  const others = endpoints.length - (on ? 1 : 0);

  useEffect(() => {
    (async () => {
      const found = checkSupport();
      if (found === 'yes') {
        const registration = await navigator.serviceWorker.getRegistration('/');
        setEndpoint((await registration?.pushManager.getSubscription())?.endpoint ?? '');
      }
      setSupport(found);
    })().catch(() => setSupport('no'));
  }, []);

  const start = (action: Parameters<typeof run>[0], done: string) => {
    setNote('');
    run(action, () => setNote(done));
  };

  const turnOn = () => start(async () => {
    const device = await subscribe(publicKey);
    const saved = await addAlertDevice(device);
    if (saved.ok) setEndpoint(device.endpoint);
    return saved;
  }, 'Alerts are on. Send a test to check.');

  return (
    <section id="alerts" aria-labelledby="alerts-title" className="card scroll-mt-6 p-5 md:p-6">
      <h2 id="alerts-title" className="text-xl font-bold">New-order alerts</h2>
      <p className="text-slate-500">
        A notification for every new order, even when this page is closed. Turn it on once on each phone or computer.
        Signing out does not stop it.
      </p>
      {support !== 'checking' && (
        <p className="mt-4 font-semibold">{HELP[support] ?? (on ? 'On for this device.' : 'Off for this device.')}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {support === 'yes' && !on && (
          <button type="button" disabled={busy} onClick={turnOn} className="btn-primary">
            {busy ? 'Turning on, please wait…' : 'Turn on alerts here'}
          </button>
        )}
        {support === 'yes' && on && (
          <>
            <button
              type="button" disabled={busy} className="btn-primary"
              onClick={() => start(() => sendTestAlert(endpoint), 'Test sent. It should appear in a few seconds.')}
            >
              Send a test alert
            </button>
            <button
              type="button" disabled={busy} className="btn"
              onClick={() => start(() => removeAlertDevice(endpoint), 'Alerts are off for this device.')}
            >
              Turn off here
            </button>
          </>
        )}
        {others > 0 && (
          <button
            type="button" disabled={busy} className="btn"
            onClick={() => start(removeAllAlertDevices, 'Alerts are off on every device.')}
          >
            Turn off on every device ({endpoints.length})
          </button>
        )}
      </div>
      <div className="mt-3 space-y-3">
        <ActionError message={error} />
        <p role="status" className="text-slate-600">{note}</p>
      </div>
    </section>
  );
}
