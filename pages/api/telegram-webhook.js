// pages/api/telegram-webhook.js
// Вебхук RetailCRM — получает события о новых заказах
// Настрой в RetailCRM: Настройки → Интеграция → Вебхуки
// URL: https://YOUR_APP.vercel.app/api/telegram-webhook

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const payload = req.body;

    // RetailCRM присылает данные в поле 'order'
    const orderData = payload.order || payload;

    if (!orderData) {
      return res.status(400).json({ error: 'No order data' });
    }

    // Считаем сумму заказа
    const sum = orderData.items?.reduce(
      (total, item) => total + (item.initialPrice || 0) * (item.quantity || 1),
      0
    ) || orderData.sumTotal || 0;

    // Отправляем уведомление только для заказов > 50 000 ₸
    if (sum > 50000) {
      await sendTelegramAlert(orderData, sum);
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ error: err.message });
  }
}

async function sendTelegramAlert(order, sum) {
  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
  const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

  if (!BOT_TOKEN || !CHAT_ID) {
    throw new Error('TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set');
  }

  const customerName = [order.firstName, order.lastName].filter(Boolean).join(' ') || 'Клиент';
  const city = order.delivery?.address?.city || 'Не указан';
  const utmSource = order.customFields?.utm_source || 'direct';
  const items = order.items?.map(i => `• ${i.productName} × ${i.quantity}`).join('\n') || '—';

  const message = [
    '🔥 *Крупный заказ!*',
    '',
    `💰 Сумма: *${sum.toLocaleString('ru-RU')} ₸*`,
    `👤 Клиент: ${customerName}`,
    `📍 Город: ${city}`,
    `📱 Телефон: ${order.phone || '—'}`,
    `🔗 Источник: ${utmSource}`,
    '',
    '*Состав заказа:*',
    items,
    '',
    `🆔 Заказ #${order.id || order.externalId || '—'}`,
  ].join('\n');

  const telegramRes = await fetch(
    `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: message,
        parse_mode: 'Markdown',
      }),
    }
  );

  const result = await telegramRes.json();
  if (!result.ok) {
    throw new Error(`Telegram API error: ${result.description}`);
  }

  console.log(`✅ Telegram уведомление отправлено для заказа на ${sum} ₸`);
}
