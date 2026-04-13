// pages/api/sync.js
// Ручной запуск синхронизации прямо из дашборда (кнопка "Обновить")
// POST /api/sync

import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const RETAILCRM_URL = process.env.RETAILCRM_URL;
  const RETAILCRM_API_KEY = process.env.RETAILCRM_API_KEY;

  if (!RETAILCRM_URL || !RETAILCRM_API_KEY) {
    return res.status(500).json({ error: 'RetailCRM env vars not set' });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );

  try {
    const params = new URLSearchParams({ limit: '100', page: '1' });
    const crmRes = await fetch(`${RETAILCRM_URL}/api/v5/orders?${params}`, {
      headers: { 'X-API-KEY': RETAILCRM_API_KEY },
    });

    const crmData = await crmRes.json();
    if (!crmData.success) {
      return res.status(502).json({ error: 'RetailCRM API error', details: crmData.errors });
    }

    const rows = (crmData.orders || []).map(order => ({
      external_id: order.externalId || `crm-${order.id}`,
      crm_id: order.id,
      first_name: order.firstName || '',
      last_name: order.lastName || '',
      phone: order.phone || '',
      email: order.email || '',
      status: order.status || 'new',
      sum_total: order.items?.reduce((s, i) => s + (i.initialPrice || 0) * (i.quantity || 1), 0) ?? 0,
      city: order.delivery?.address?.city || '',
      utm_source: order.customFields?.utm_source || 'direct',
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from('orders')
      .upsert(rows, { onConflict: 'external_id' });

    if (error) throw error;

    return res.status(200).json({ ok: true, synced: rows.length });
  } catch (err) {
    console.error('Sync error:', err);
    return res.status(500).json({ error: err.message });
  }
}
