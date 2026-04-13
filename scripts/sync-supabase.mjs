// scripts/sync-supabase.js
// Синхронизирует заказы из RetailCRM в Supabase
// Запуск: node scripts/sync-supabase.js
//
// SQL для создания таблицы в Supabase:
// -----------------------------------------
// CREATE TABLE orders (
//   id SERIAL PRIMARY KEY,
//   external_id TEXT UNIQUE,
//   crm_id INTEGER,
//   first_name TEXT,
//   last_name TEXT,
//   phone TEXT,
//   email TEXT,
//   status TEXT,
//   sum_total NUMERIC,
//   city TEXT,
//   utm_source TEXT,
//   created_at TIMESTAMPTZ DEFAULT NOW(),
//   updated_at TIMESTAMPTZ DEFAULT NOW()
// );
// -----------------------------------------


import { createClient } from '@supabase/supabase-js';

const RETAILCRM_URL = process.env.RETAILCRM_URL;
const RETAILCRM_API_KEY = process.env.RETAILCRM_API_KEY;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!RETAILCRM_URL || !RETAILCRM_API_KEY || !SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Проверь все переменные в .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Получаем все заказы из RetailCRM (с пагинацией)
async function fetchAllOrders() {
  const allOrders = [];
  let page = 1;
  const limit = 100;

  while (true) {
    const params = new URLSearchParams({
      limit: limit.toString(),
      page: page.toString(),
    });

    const res = await fetch(`${RETAILCRM_URL}/api/v5/orders?${params}`, {
      headers: { 'X-API-KEY': RETAILCRM_API_KEY },
    });

    const data = await res.json();

    if (!data.success) {
      throw new Error(`RetailCRM error: ${JSON.stringify(data.errors)}`);
    }

    const orders = data.orders || [];
    allOrders.push(...orders);

    console.log(`📥 Страница ${page}: получено ${orders.length} заказов (всего: ${allOrders.length})`);

    // Проверяем есть ли ещё страницы
    const totalCount = data.pagination?.totalCount || 0;
    if (allOrders.length >= totalCount || orders.length < limit) break;

    page++;
    await new Promise(r => setTimeout(r, 200));
  }

  return allOrders;
}

// Маппим заказ RetailCRM → строку Supabase
function mapOrder(order) {
  const sumTotal = order.items?.reduce(
    (sum, item) => sum + (item.initialPrice || 0) * (item.quantity || 1), 0
  ) || order.sumTotal || 0;

  return {
    external_id: order.externalId || `crm-${order.id}`,
    crm_id: order.id,
    first_name: order.firstName || '',
    last_name: order.lastName || '',
    phone: order.phone || '',
    email: order.email || '',
    status: order.status || 'new',
    sum_total: sumTotal,
    city: order.delivery?.address?.city || '',
    utm_source: order.customFields?.utm_source || 'direct',
    updated_at: new Date().toISOString(),
  };
}

async function main() {
  console.log('🔄 Синхронизация RetailCRM → Supabase\n');

  // Получаем заказы из CRM
  const crmOrders = await fetchAllOrders();
  console.log(`\n✅ Всего из RetailCRM: ${crmOrders.length} заказов`);

  if (crmOrders.length === 0) {
    console.log('Нет заказов для синхронизации.');
    return;
  }

  // Upsert в Supabase батчами по 50
  const batchSize = 50;
  let upserted = 0;

  for (let i = 0; i < crmOrders.length; i += batchSize) {
    const batch = crmOrders.slice(i, i + batchSize).map(mapOrder);

    const { error } = await supabase
      .from('orders')
      .upsert(batch, { onConflict: 'external_id' });

    if (error) {
      console.error(`❌ Ошибка upsert батча ${i / batchSize + 1}:`, error.message);
    } else {
      upserted += batch.length;
      console.log(`✅ Записано в Supabase: ${upserted}/${crmOrders.length}`);
    }
  }

  console.log('\n🎉 Синхронизация завершена!');
}

main().catch(console.error);
