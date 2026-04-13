// lib/demo-data.js
// Генерирует статистику из mock_orders.json для демо-режима.
// Используется в /api/orders когда Supabase не настроен.

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadMockOrders() {
  try {
    const p = join(__dirname, '..', 'mock_orders.json');
    return JSON.parse(readFileSync(p, 'utf-8'));
  } catch {
    return [];
  }
}

// Имитируем created_at — распределяем 50 заказов по последним 30 дням
function assignDates(orders) {
  const now = Date.now();
  const dayMs = 86400000;
  return orders.map((o, i) => {
    // Случайная дата в пределах последних 30 дней, но детерминированная
    const offsetDays = Math.floor((i * 7 + 3) % 30);
    const d = new Date(now - offsetDays * dayMs);
    return { ...o, created_at: d.toISOString() };
  });
}

export function buildDemoStats() {
  const raw = loadMockOrders();
  const orders = assignDates(raw);

  // Нормализуем в плоский формат как в Supabase
  const flat = orders.map((o, i) => ({
    id: i + 1,
    external_id: `mock-${i + 1}`,
    first_name: o.firstName,
    last_name: o.lastName,
    phone: o.phone,
    email: o.email,
    status: o.status || 'new',
    sum_total: o.items.reduce((s, item) => s + item.initialPrice * item.quantity, 0),
    city: o.delivery?.address?.city || '',
    utm_source: o.customFields?.utm_source || 'direct',
    created_at: o.created_at,
  }));

  // Агрегация по городам
  const byCity = Object.entries(
    flat.reduce((acc, o) => {
      acc[o.city || 'Другое'] = (acc[o.city || 'Другое'] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Агрегация по источникам
  const bySource = Object.entries(
    flat.reduce((acc, o) => {
      acc[o.utm_source] = (acc[o.utm_source] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Временной ряд по дням
  const byDay = flat.reduce((acc, o) => {
    const day = o.created_at.slice(0, 10);
    if (!acc[day]) acc[day] = { date: day, count: 0, revenue: 0 };
    acc[day].count++;
    acc[day].revenue += Number(o.sum_total);
    return acc;
  }, {});
  const timeline = Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date));

  const totalRevenue = flat.reduce((s, o) => s + Number(o.sum_total), 0);

  return {
    orders: flat,
    stats: {
      total: flat.length,
      totalRevenue,
      avgOrder: flat.length ? Math.round(totalRevenue / flat.length) : 0,
      byCity,
      bySource,
      timeline,
    },
    isDemo: true,
  };
}
