// pages/api/cron-sync.js
// Автоматическая синхронизация RetailCRM → Supabase каждые 30 минут
// (Vercel Cron, настроен в vercel.json)

import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  // Защита от случайных вызовов
  if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const RETAILCRM_URL = process.env.RETAILCRM_URL;
  const RETAILCRM_API_KEY = process.env.RETAILCRM_API_KEY;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
  );

  try {
    // Получаем последние заказы (1 страница = последние 100)
    const params = new URLSearchParams({ limit: '100', page: '1' });
    const crmRes = await fetch(`${RETAILCRM_URL}/api/v5/orders?${params}`, {
      headers: { 'X-API-KEY': RETAILCRM_API_KEY },
    });

    const crmData = await crmRes.json();
    if (!crmData.success) throw new Error('RetailCRM fetch failed');

    const orders = (crmData.orders || []).map(order => ({
      external_id: order.externalId || `crm-${order.id}`,
      crm_id: order.id,
      first_name: order.firstName || '',
      last_name: order.lastName || '',
      phone: order.phone || '',
      email: order.email || '',
      status: order.status || 'new',
      sum_total: order.items?.reduce((s, i) => s + i.initialPrice * i.quantity, 0) || 0,
      city: order.delivery?.address?.city || '',
      utm_source: order.customFields?.utm_source || 'direct',
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from('orders')
      .upsert(orders, { onConflict: 'external_id' });

    if (error) throw error;

    return res.status(200).json({ ok: true, synced: orders.length });
  } catch (err) {
    console.error('Cron sync error:', err);
    return res.status(500).json({ error: err.message });
  }
}
