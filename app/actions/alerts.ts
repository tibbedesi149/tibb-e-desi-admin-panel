'use server';

import { asAdmin } from '@/lib/admin-db';
import { sendAlert, type AlertDevice } from '@/lib/alerts';

// Every action goes through asAdmin(), which checks the session first.

export async function addAlertDevice(device: AlertDevice) {
  return asAdmin(async (db) => {
    const { endpoint, p256dh, auth } = device ?? {};
    const valid = [endpoint, p256dh, auth].every((v) => typeof v === 'string' && v && v.length < 2000);
    if (!valid || !endpoint.startsWith('https://')) throw new Error('This browser gave no address for alerts');
    const { error } = await db.from('alert_devices').upsert({ endpoint, p256dh, auth }, { onConflict: 'endpoint' });
    if (error) throw error;
  });
}

export async function removeAlertDevice(endpoint: string) {
  return asAdmin(async (db) => {
    const { error } = await db.from('alert_devices').delete().eq('endpoint', String(endpoint));
    if (error) throw error;
  });
}

export async function removeAllAlertDevices() {
  return asAdmin(async (db) => {
    const { error } = await db.from('alert_devices').delete().neq('endpoint', '');
    if (error) throw error;
  });
}

export async function sendTestAlert(endpoint: string) {
  return asAdmin(async (db) => {
    const { data, error } = await db.from('alert_devices').select('endpoint, p256dh, auth').eq('endpoint', String(endpoint));
    if (error) throw error;
    const alert = { title: 'Alerts are working', body: 'You will see a message like this for every new order.', url: '/orders', tag: 'test' };
    if (!(await sendAlert(db, data as AlertDevice[], alert))) {
      throw new Error('The test alert could not be sent. Turn alerts off and on again on this device.');
    }
  });
}
