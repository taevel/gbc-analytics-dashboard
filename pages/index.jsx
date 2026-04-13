// pages/index.jsx
import { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';

const COLORS = ['#f97316', '#fb923c', '#fdba74', '#fed7aa', '#c7d2fe', '#94a3b8'];

const SOURCE_COLORS = {
  instagram: '#e1306c',
  google:    '#4285f4',
  tiktok:    '#2dd4bf',
  direct:    '#6366f1',
  referral:  '#10b981',
};

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="stat-card" style={{ '--accent': accent }}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div className="ct-label">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="ct-value" style={{ color: p.color }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString('ru-RU') : p.value}
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState(null);
  const [error, setError]     = useState(null);

  function loadData() {
    setLoading(true);
    setError(null);
    fetch('/api/orders')
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error);
        else setData(d);
        setLoading(false);
      })
      .catch(e => { setError(e.message); setLoading(false); });
  }

  useEffect(() => { loadData(); }, []);

  async function handleSync() {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res  = await fetch('/api/sync', { method: 'POST' });
      const json = await res.json();
      if (json.ok) {
        setSyncMsg(`✅ Синхронизировано: ${json.synced} заказов`);
        loadData();
      } else {
        setSyncMsg(`❌ ${json.error}`);
        setSyncing(false);
      }
    } catch (e) {
      setSyncMsg(`❌ ${e.message}`);
      setSyncing(false);
    }
    setTimeout(() => setSyncMsg(null), 5000);
  }

  const fmt = n => Number(n).toLocaleString('ru-RU');

  return (
    <>
      <header className="header">
        <div className="logo-dot" />
        <h1>GBC Analytics</h1>
        <span className="header-sub">Дашборд заказов · Nova Collection</span>
        <button className="sync-btn" onClick={handleSync} disabled={syncing}>
          {syncing ? <span className="sync-spinner" /> : '↻'}
          {syncing ? 'Синхронизация...' : 'Обновить из CRM'}
        </button>
      </header>

      {syncMsg && <div className="sync-msg">{syncMsg}</div>}

      <main className="main">
        {loading && (
          <div className="loading">
            <span className="pulse" />
            Загружаем данные...
          </div>
        )}

        {error && (
          <div className="error-screen">
            <div>⚠️ Ошибка загрузки данных</div>
            <div className="error-hint">
              {error}
              <br /><br />
              Проверь NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY в .env.local
            </div>
          </div>
        )}

        {!loading && !error && data && (
          <>
            {data.isDemo && (
              <div className="demo-banner">
                <span className="demo-icon">🧪</span>
                <span>
                  <strong>Демо-режим</strong> — данные из <code>mock_orders.json</code>.
                  Заполни <code>.env.local</code> и запусти <code>npm run sync-supabase</code>.
                </span>
              </div>
            )}

            {/* ── KPI cards ── */}
            <div className="stats-grid">
              <StatCard label="Всего заказов"  value={data.stats.total}                     sub="за всё время"      accent="#f97316" />
              <StatCard label="Общая выручка"  value={`${fmt(data.stats.totalRevenue)} ₸`} sub="сумма всех заказов" accent="#6366f1" />
              <StatCard label="Средний чек"    value={`${fmt(data.stats.avgOrder)} ₸`}     sub="на заказ"          accent="#10b981" />
            </div>

            {/* ── Charts ── */}
            <div className="charts-grid">

              {/* Timeline */}
              <div className="chart-card full">
                <div className="chart-title">Заказы по датам</div>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={data.stats.timeline} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2e" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="count" stroke="#f97316" strokeWidth={2} dot={false} name="Заказов" />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* По городам */}
              <div className="chart-card">
                <div className="chart-title">Заказы по городам</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.stats.byCity} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2e" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} name="Заказов">
                      {data.stats.byCity.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* По источникам */}
              <div className="chart-card">
                <div className="chart-title">Источники трафика</div>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={data.stats.bySource}
                      dataKey="value"
                      nameKey="name"
                      cx="50%" cy="50%"
                      outerRadius={80}
                      innerRadius={45}
                      paddingAngle={3}
                    >
                      {data.stats.bySource.map((entry, i) => (
                        <Cell key={i} fill={SOURCE_COLORS[entry.name] || COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [val, name]}
                      contentStyle={{ background: '#1e1e2e', border: '1px solid #2d2d3d', borderRadius: 8, fontSize: 12 }}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* ── Table ── */}
            <div className="table-card">
              <div className="table-header">
                <div className="chart-title">Последние заказы</div>
                <span className="badge">{data.orders.length} записей</span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Клиент</th>
                    <th>Город</th>
                    <th>Сумма</th>
                    <th>Источник</th>
                    <th>Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.slice(0, 20).map((order) => {
                    const sum = Number(order.sum_total);
                    return (
                      <tr key={order.id} className={sum > 50000 ? 'high-row' : ''}>
                        <td>{order.first_name} {order.last_name}</td>
                        <td>
                          <span className={`city-pill city-${order.city}`}>
                            {order.city || '—'}
                          </span>
                        </td>
                        <td className={sum > 50000 ? 'amount-high' : ''}>
                          {fmt(sum)} ₸
                        </td>
                        <td style={{ color: SOURCE_COLORS[order.utm_source] || '#94a3b8' }}>
                          {order.utm_source || 'direct'}
                        </td>
                        <td style={{ color: '#64748b', fontSize: 12 }}>{order.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </>
  );
}