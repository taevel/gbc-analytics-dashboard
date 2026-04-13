// scripts/upload-orders.js
// Загружает mock_orders.json в RetailCRM через API
// Запуск: node scripts/upload-orders.js


import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const RETAILCRM_URL = process.env.RETAILCRM_URL;
const RETAILCRM_API_KEY = process.env.RETAILCRM_API_KEY;

if (!RETAILCRM_URL || !RETAILCRM_API_KEY) {
  console.error('❌ Заполни RETAILCRM_URL и RETAILCRM_API_KEY в .env файле');
  process.exit(1);
}

// Читаем mock данные
const ordersPath = join(__dirname, '..', 'mock_orders.json');
const orders = JSON.parse(readFileSync(ordersPath, 'utf-8'));

// Считаем сумму заказа
function calcOrderSum(items) {
  return items.reduce((sum, item) => sum + item.initialPrice * item.quantity, 0);
}

// Формируем тело запроса для RetailCRM
function buildOrderPayload(order, index) {
  return {
    externalId: `mock-order-${index + 1}`,
    firstName: order.firstName,
    lastName: order.lastName,
    phone: order.phone,
    email: order.email,
    orderType: order.orderType,
    orderMethod: order.orderMethod,
    status: order.status,
    sumTotal: calcOrderSum(order.items),
    items: order.items.map((item, i) => ({
      externalIds: [{ code: 'externalId', value: `item-${index + 1}-${i + 1}` }],
      productName: item.productName,
      quantity: item.quantity,
      initialPrice: item.initialPrice,
    })),
    delivery: {
      address: order.delivery.address,
    },
    customFields: order.customFields,
  };
}

async function createOrder(payload) {
  const formData = new URLSearchParams();
  formData.append('order', JSON.stringify(payload));
  formData.append('site', 'default');

  const res = await fetch(`${RETAILCRM_URL}/api/v5/orders/create`, {
    method: 'POST',
    headers: {
      'X-API-KEY': RETAILCRM_API_KEY,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formData.toString(),
  });

  const data = await res.json();
  return data;
}

async function main() {
  console.log(`📦 Загружаем ${orders.length} заказов в RetailCRM...\n`);

  let success = 0;
  let failed = 0;

  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    const payload = buildOrderPayload(order, i);

    try {
      const result = await createOrder(payload);

      if (result.success) {
        success++;
        const sum = calcOrderSum(order.items);
        console.log(`✅ [${i + 1}/${orders.length}] ${order.firstName} ${order.lastName} — ${sum.toLocaleString('ru-RU')} ₸ (ID: ${result.id})`);
      } else {
        failed++;
        console.error(`❌ [${i + 1}/${orders.length}] Ошибка: ${JSON.stringify(result.errors)}`);
      }
    } catch (err) {
      failed++;
      console.error(`❌ [${i + 1}/${orders.length}] Исключение: ${err.message}`);
    }

    // Пауза 300мс чтобы не превысить rate limit RetailCRM
    await new Promise(r => setTimeout(r, 300));
  }

  console.log(`\n📊 Итог: ${success} успешно, ${failed} ошибок`);
}

main().catch(console.error);
