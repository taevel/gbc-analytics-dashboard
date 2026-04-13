// scripts/setup-telegram.mjs
// Запуск: npm run setup-telegram
// Проверяет бота, показывает chat_id и регистрирует вебхук

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const VERCEL_URL = process.env.VERCEL_URL; // yourapp.vercel.app (без https://)

if (!BOT_TOKEN) {
  console.error('❌ Добавь TELEGRAM_BOT_TOKEN в .env.local');
  process.exit(1);
}

async function tg(method, body = {}) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function main() {
  // 1. Проверяем бота
  console.log('🤖 Проверяем бота...');
  const me = await tg('getMe');
  if (!me.ok) {
    console.error('❌ Неверный токен:', me.description);
    process.exit(1);
  }
  console.log(`✅ Бот: @${me.result.username} (${me.result.first_name})\n`);

  // 2. Ищем chat_id в последних обновлениях
  console.log('📨 Проверяем обновления (нужно написать /start боту сначала)...');
  const updates = await tg('getUpdates', { limit: 5 });

  if (updates.ok && updates.result.length > 0) {
    const lastMsg = updates.result[updates.result.length - 1];
    const chatId = lastMsg.message?.chat?.id;
    const from = lastMsg.message?.from;
    if (chatId) {
      console.log(`✅ Найден Chat ID: ${chatId}`);
      console.log(`   Отправитель: ${from?.first_name} ${from?.last_name || ''} (@${from?.username || '—'})`);
      console.log(`\n📋 Добавь в .env.local:\n   TELEGRAM_CHAT_ID=${chatId}\n`);
    }
  } else {
    console.log('⚠️  Нет обновлений. Напиши боту /start и запусти скрипт снова.\n');
  }

  // 3. Регистрируем вебхук (если задан VERCEL_URL)
  if (VERCEL_URL) {
    const webhookUrl = `https://${VERCEL_URL}/api/telegram-webhook`;
    console.log(`🔗 Регистрируем вебхук: ${webhookUrl}`);
    const webhook = await tg('setWebhook', { url: webhookUrl });
    if (webhook.ok) {
      console.log('✅ Вебхук зарегистрирован!');
    } else {
      console.error('❌ Ошибка вебхука:', webhook.description);
    }
  } else {
    console.log('ℹ️  Вебхук не настроен — добавь VERCEL_URL в .env.local после деплоя');
    console.log('   Или в RetailCRM: Настройки → Интеграция → Вебхуки\n');
  }

  // 4. Отправляем тестовое сообщение
  const CHAT_ID = process.env.TELEGRAM_CHAT_ID;
  if (CHAT_ID) {
    console.log('\n📤 Отправляем тестовое сообщение...');
    const send = await tg('sendMessage', {
      chat_id: CHAT_ID,
      text: [
        '✅ *GBC Analytics — бот настроен!*',
        '',
        'Буду присылать уведомления о заказах',
        'суммой больше *50 000 ₸*',
        '',
        '🔥 _Nova Collection Dashboard_',
      ].join('\n'),
      parse_mode: 'Markdown',
    });
    if (send.ok) {
      console.log('✅ Тестовое сообщение отправлено!');
    } else {
      console.error('❌ Ошибка отправки:', send.description);
    }
  }
}

main().catch(console.error);
