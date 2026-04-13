# GBC Analytics Dashboard

Тестовое задание — AI Tools Specialist. Мини-дашборд заказов на базе RetailCRM + Supabase + Vercel + Telegram.

---

## Стек

| Слой | Технология |
|---|---|
| Фронтенд | Next.js 14, React 18, Recharts |
| База данных | Supabase (PostgreSQL) |
| CRM | RetailCRM API v5 |
| Деплой | Vercel + Cron Jobs |
| Уведомления | Telegram Bot API |

---

## Быстрый старт (демо-режим)

Дашборд работает **без каких-либо ключей** — сразу показывает данные из `mock_orders.json`:

```bash
git clone https://github.com/YOUR_USERNAME/gbc-analytics-dashboard
cd gbc-analytics-dashboard
npm install
npm run dev
# Открывай http://localhost:3000
```

В демо-режиме отображается синий баннер. Для переключения на реальные данные — следуй шагам ниже.

---

## Структура проекта

```
gbc-analytics-dashboard/
├── pages/
│   ├── index.jsx              # Дашборд (графики + таблица)
│   ├── _app.jsx               # Next.js обёртка + <head>
│   └── api/
│       ├── orders.js          # GET: статистика из Supabase (или демо)
│       ├── sync.js            # POST: ручная синхронизация CRM → Supabase
│       ├── cron-sync.js       # Vercel Cron: авто-синхронизация каждые 30 мин
│       └── telegram-webhook.js # POST: вебхук RetailCRM для Telegram уведомлений
├── scripts/
│   ├── upload-orders.mjs      # Загрузка mock_orders.json → RetailCRM
│   ├── sync-supabase.mjs      # Ручная синхронизация RetailCRM → Supabase
│   ├── setup-telegram.mjs     # Проверка бота, получение chat_id, регистрация вебхука
│   └── test-webhook.mjs       # Тест Telegram уведомлений
├── lib/
│   ├── supabase.js            # Supabase клиент
│   └── demo-data.js           # Генератор демо-статистики из mock_orders.json
├── supabase/
│   └── migration.sql          # SQL: таблица, индексы, RLS политики
├── mock_orders.json           # 50 тестовых заказов
├── .env.example               # Шаблон переменных окружения
└── vercel.json                # Cron Jobs конфиг
```

---

## Шаг 1 — Supabase

1. Создай проект на [supabase.com](https://supabase.com)
2. Открой **SQL Editor** → выполни `supabase/migration.sql` целиком
3. Скопируй из **Project Settings → API**:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_KEY`

---

## Шаг 2 — RetailCRM

1. Зарегистрируйся на [retailcrm.ru](https://retailcrm.ru/) (демо-аккаунт)
2. Создай API-ключ: **Настройки → Интеграция → API-ключи**
3. Запомни URL аккаунта: `https://yourstore.retailcrm.ru`

---

## Шаг 3 — Telegram Bot

1. Напиши [@BotFather](https://t.me/BotFather): `/newbot` → получи токен
2. Напиши своему новому боту `/start`
3. Запусти скрипт — он найдёт `chat_id` и отправит тестовое сообщение:

```bash
TELEGRAM_BOT_TOKEN=ваш_токен node scripts/setup-telegram.mjs
```

---

## Шаг 4 — Заполни .env.local

```bash
cp .env.example .env.local
# Открой .env.local и заполни все значения
```

```env
RETAILCRM_URL=https://yourstore.retailcrm.ru
RETAILCRM_API_KEY=xxxxxxxxxxxx

NEXT_PUBLIC_SUPABASE_URL=https://abcdef.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_KEY=eyJ...

TELEGRAM_BOT_TOKEN=1234567890:AAE...
TELEGRAM_CHAT_ID=123456789

CRON_SECRET=любая_случайная_строка_для_защиты_крона
```

---

## Шаг 5 — Загрузи заказы и синхронизируй

```bash
npm run upload-orders    # 50 заказов из mock_orders.json → RetailCRM
npm run sync-supabase    # RetailCRM → Supabase
npm run dev              # Открой localhost:3000 — данные из Supabase
```

---

## Шаг 6 — Деплой на Vercel

```bash
npx vercel --prod
```

В **Vercel Dashboard → Settings → Environment Variables** добавь все переменные из `.env.local`.

В `vercel.json` уже настроен Cron Job — синхронизация каждые 30 минут автоматически.

---

## Шаг 7 — Вебхук RetailCRM

В RetailCRM: **Настройки → Интеграция → Вебхуки → Добавить**

| Поле | Значение |
|---|---|
| URL | `https://yourapp.vercel.app/api/telegram-webhook` |
| Событие | `orderCreate` |
| Метод | POST |

Тест на продакшне:
```bash
node --env-file=.env.local scripts/test-webhook.mjs https://yourapp.vercel.app
```

Бот присылает уведомление при заказе **> 50 000 ₸**.

---

## Все команды

```bash
npm run dev              # Дашборд на localhost:3000
npm run upload-orders    # Загрузка 50 заказов в RetailCRM
npm run sync-supabase    # Синхронизация RetailCRM → Supabase
npm run setup-telegram   # Настройка бота + получение chat_id
npm run test-webhook     # Тест Telegram уведомления локально
npm run build            # Production сборка
```

---

## Промпты Claude Code

### Шаг 2 — Загрузка заказов
```
Напиши Node.js ESM скрипт без dotenv (используем --env-file флаг).
Загружает массив из mock_orders.json в RetailCRM API v5.
POST /api/v5/orders/create, формат application/x-www-form-urlencoded,
поле order = JSON.stringify(payload). Rate limiting 300мс между запросами,
логирование прогресса [N/50], подсчёт суммы items[].initialPrice * quantity.
```

### Шаг 3 — Синхронизация в Supabase
```
Node.js ESM скрипт: получи все заказы из RetailCRM API v5 с пагинацией
(limit=100, проверяй pagination.totalCount). Замапь в плоскую структуру
{external_id, crm_id, first_name, last_name, phone, email, status, sum_total,
city, utm_source}. Upsert в Supabase батчами по 50, onConflict: external_id.
Используй @supabase/supabase-js с SUPABASE_SERVICE_KEY.
```

### Шаг 4 — Дашборд
```
Next.js 14 дашборд, тёмная тема (#0a0a0f фон, #f97316 акцент, шрифт
Unbounded для заголовков). Recharts:
- LineChart с двумя осями: количество заказов (orange) и выручка (indigo) по дням
- BarChart заказов по городам с разными цветами
- PieChart по utm_source (instagram=#e1306c, google=#4285f4, tiktok=#010101)
- Таблица с подсветкой строк > 50000 ₸ и иконкой 🔥
- Кнопка "Обновить из CRM" с spinner (POST /api/sync)
- Toast уведомление после sync
- Демо-баннер когда isDemo=true в ответе API
```

### Шаг 5 — Telegram вебхук
```
Next.js API route /api/telegram-webhook. Принимает POST от RetailCRM,
считает сумму из items[].initialPrice * quantity, при > 50000 шлёт
в Telegram Markdown сообщение: 🔥 заголовок, сумма, имя, город, телефон,
источник, список позиций, номер заказа. Telegram Bot API sendMessage,
parse_mode: Markdown.
```

### SQL миграция
```
SQL для Supabase: таблица orders (external_id UNIQUE, crm_id, first_name,
last_name, phone, email, status, sum_total NUMERIC, city, utm_source,
created_at TIMESTAMPTZ DEFAULT NOW, updated_at). Индексы на city, utm_source,
created_at, sum_total. Функция и триггер set_updated_at. RLS включён,
политика public_read (SELECT USING true), service_write (ALL для service_role).
```

---

## Где застрял и как решил

**RetailCRM: формат запроса**
API v5 принимает не JSON body, а `application/x-www-form-urlencoded` с полем `order` как JSON-строка внутри. Документация неочевидна — нашёл в примерах на GitHub. Переписал с URLSearchParams.

**Supabase RLS блокировал чтение**
После включения Row Level Security дашборд перестал получать данные через anon key. Решение: `CREATE POLICY "public_read" ON orders FOR SELECT USING (true)`.

**Telegram: пустой getUpdates**
`getUpdates` возвращал пустой массив. Оказалось, нужно сначала написать боту хоть одно сообщение — тогда появляется запись с chat_id.

**Vercel Cron без авторизации**
Cron endpoint вызывался посторонними ботами. Добавил проверку `Authorization: Bearer CRON_SECRET` — Vercel автоматически добавляет этот заголовок при вызове крона если настроить в vercel.json.

**Демо-режим**
При первом деплое до заполнения env переменных дашборд показывал ошибку. Добавил автоматический fallback на `mock_orders.json` через `lib/demo-data.js` — теперь дашборд работает сразу после `npm run dev`.

---

## Результат

- 🌐 Дашборд: `https://YOUR_APP.vercel.app`
- 📦 50 заказов загружены в RetailCRM и синхронизированы в Supabase
- 🤖 Telegram-бот уведомляет о заказах > 50 000 ₸
- ⚙️ Авто-синхронизация каждые 30 мин через Vercel Cron
