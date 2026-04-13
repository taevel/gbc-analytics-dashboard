// scripts/test-webhook.mjs
// Тестирует Telegram-уведомление, отправляя POST к /api/telegram-webhook
// Запуск: node --env-file=.env.local scripts/test-webhook.mjs [url]
//
// Примеры:
//   node --env-file=.env.local scripts/test-webhook.mjs                      # локально (localhost:3000)
//   node --env-file=.env.local scripts/test-webhook.mjs https://app.vercel.app  # продакшн

const baseUrl = process.argv[2]?.replace(/\/$/, '') || 'http://localhost:3000';
const webhookUrl = `${baseUrl}/api/telegram-webhook`;

// Тестовый заказ — сумма 75 000 ₸ (должен триггерить уведомление)
const testOrderBig = {
  order: {
    id: 9999,
    externalId: 'test-big-order',
    firstName: 'Тест',
    lastName: 'Большой заказ',
    phone: '+77001234567',
    email: 'test@test.com',
    status: 'new',
    items: [
      { productName: 'Утягивающее боди Nova Body', quantity: 2, initialPrice: 35000 },
      { productName: 'Бюстье корректирующее Nova Lift', quantity: 1, initialPrice: 5000 },
    ],
    delivery: { address: { city: 'Алматы', text: 'ул. Тестовая 1' } },
    customFields: { utm_source: 'instagram' },
  },
};

// Тестовый заказ — сумма 12 000 ₸ (НЕ должен триггерить)
const testOrderSmall = {
  order: {
    id: 9998,
    externalId: 'test-small-order',
    firstName: 'Тест',
    lastName: 'Маленький заказ',
    phone: '+77009876543',
    items: [
      { productName: 'Корректирующие шорты Nova Shape', quantity: 1, initialPrice: 12000 },
    ],
    delivery: { address: { city: 'Астана' } },
    customFields: { utm_source: 'google' },
  },
};

async function sendTest(label, payload) {
  console.log(`\n📤 Тест: ${label}`);
  console.log(`   URL: ${webhookUrl}`);

  const sum = payload.order.items.reduce((s, i) => s + i.initialPrice * i.quantity, 0);
  console.log(`   Сумма: ${sum.toLocaleString('ru-RU')} ₸ ${sum > 50000 ? '→ уведомление ДОЛЖНО прийти' : '→ уведомление НЕ должно прийти'}`);

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = { raw: text }; }

    if (res.ok && json.ok) {
      console.log(`   ✅ Вебхук ответил OK (${res.status})`);
    } else {
      console.log(`   ❌ Статус ${res.status}:`, json);
    }
  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      console.error(`   ❌ Сервер не запущен. Запусти: npm run dev`);
    } else {
      console.error(`   ❌ Ошибка:`, err.message);
    }
  }
}

async function main() {
  console.log('🧪 Тест Telegram webhook\n');
  console.log('Убедись что:');
  console.log('  1. Сервер запущен (npm run dev)');
  console.log('  2. TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID заполнены в .env.local\n');

  await sendTest('Крупный заказ > 50 000 ₸', testOrderBig);
  await new Promise(r => setTimeout(r, 1000));
  await sendTest('Маленький заказ < 50 000 ₸', testOrderSmall);

  console.log('\n✅ Тесты завершены. Проверь Telegram.');
}

main().catch(console.error);
