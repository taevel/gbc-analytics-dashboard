-- supabase/migration.sql
-- Выполни этот файл в Supabase → SQL Editor

-- Таблица заказов
CREATE TABLE IF NOT EXISTS orders (
  id            SERIAL PRIMARY KEY,
  external_id   TEXT UNIQUE NOT NULL,
  crm_id        INTEGER,
  first_name    TEXT NOT NULL DEFAULT '',
  last_name     TEXT NOT NULL DEFAULT '',
  phone         TEXT,
  email         TEXT,
  status        TEXT NOT NULL DEFAULT 'new',
  sum_total     NUMERIC NOT NULL DEFAULT 0,
  city          TEXT,
  utm_source    TEXT DEFAULT 'direct',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Индексы для быстрых аналитических запросов
CREATE INDEX IF NOT EXISTS idx_orders_created_at  ON orders (created_at);
CREATE INDEX IF NOT EXISTS idx_orders_city        ON orders (city);
CREATE INDEX IF NOT EXISTS idx_orders_utm_source  ON orders (utm_source);
CREATE INDEX IF NOT EXISTS idx_orders_sum_total   ON orders (sum_total);
CREATE INDEX IF NOT EXISTS idx_orders_status      ON orders (status);

-- Автоматически обновляем updated_at при изменении строки
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_updated_at ON orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Row Level Security
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Публичное чтение (для дашборда через anon key)
DROP POLICY IF EXISTS "public_read" ON orders;
CREATE POLICY "public_read" ON orders
  FOR SELECT USING (true);

-- Запись только через service_role (скрипты синхронизации)
DROP POLICY IF EXISTS "service_write" ON orders;
CREATE POLICY "service_write" ON orders
  FOR ALL USING (auth.role() = 'service_role');

-- Проверка результата
SELECT 'Таблица orders создана ✅' AS result;
SELECT COUNT(*) AS "заказов в таблице" FROM orders;
