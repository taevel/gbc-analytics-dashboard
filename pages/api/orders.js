// pages/api/orders.js
import { createClient } from '@supabase/supabase-js';

// Проверяем, настроен ли Supabase
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const isSupabaseConfigured =
  SUPABASE_URL &&
  SUPABASE_KEY &&
  !SUPABASE_URL.includes('your-project') &&
  !SUPABASE_KEY.includes('your_');

export default async function handler(req, res) {
  // DEMO MODE — возвращаем данные из mock_orders.json
  if (!isSupabaseConfigured) {
    const { buildDemoStats } = await import('../../lib/demo-data.js');
    return res.status(200).json(buildDemoStats());
  }

  // PRODUCTION MODE — Supabase
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  // Агрегируем по городам
  const byCity = Object.entries(
    data.reduce((acc, o) => {
      const c = o.city || 'Другое';
      acc[c] = (acc[c] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // По источникам
  const bySource = Object.entries(
    data.reduce((acc, o) => {
      const s = o.utm_source || 'direct';
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Временной ряд
  const byDay = data.reduce((acc, o) => {
    const day = (o.created_at || '').slice(0, 10) || 'unknown';
    if (!acc[day]) acc[day] = { date: day, count: 0, revenue: 0 };
    acc[day].count++;
    acc[day].revenue += Number(o.sum_total) || 0;
    return acc;
  }, {});
  const timeline = Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));

  const totalRevenue = data.reduce((s, o) => s + (Number(o.sum_total) || 0), 0);

  return res.status(200).json({
    orders: data,
    stats: {
      total: data.length,
      totalRevenue,
      avgOrder: data.length ? Math.round(totalRevenue / data.length) : 0,
      byCity,
      bySource,
      timeline,
    },
    isDemo: false,
  });
}
