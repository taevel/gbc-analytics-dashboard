// test-connection.js
// Запуск: node --env-file=.env.local test-connection.js

const RETAILCRM_URL = process.env.RETAILCRM_URL;
const RETAILCRM_API_KEY = process.env.RETAILCRM_API_KEY;

if (!RETAILCRM_URL || !RETAILCRM_API_KEY) {
  console.error('❌ Не найдены переменные окружения');
  process.exit(1);
}

// 🎯 Тестируем эндпоинт, который реально используется
const endpoints = [
  `${RETAILCRM_URL}/api/v5/system-info`,  // Базовая проверка
  `${RETAILCRM_URL}/api/v5/orders`,       // Проверка доступа к заказам
];

for (const url of endpoints) {
  console.log(`\n🔗 Тестирую: ${url}`);
  
  try {
    const res = await fetch(url, {
      headers: { 'X-API-KEY': RETAILCRM_API_KEY }
    });

    console.log(`📡 Статус: ${res.status} ${res.statusText}`);
    console.log(`📦 Content-Type: ${res.headers.get('content-type')}`);
    
    const text = await res.text();
    
    if (text.startsWith('<')) {
      console.error('❌ Получен HTML!');
      console.error(text.slice(0, 400));
    } else {
      console.log('✅ Ответ:', text.length > 300 ? text.slice(0, 300) + '...' : text);
    }
  } catch (err) {
    console.error('❌ Ошибка:', err.message);
  }
}