import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { format, parseISO } from 'date-fns';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-xl text-xs">
      <p className="text-muted mb-0.5">{label}</p>
      <p className="text-ink font-medium">{payload[0].value} tasks</p>
    </div>
  );
}

export default function DailyTrend({ analytics, loading }) {
  const raw = analytics?.byDay || [];
  const data = raw.map(d => ({
    date:  (() => { try { return format(parseISO(d.date), 'dd MMM'); } catch { return d.date; } })(),
    count: d.count,
  }));

  return (
    <div className="card p-6">
      <h3 className="font-display text-base font-semibold text-ink mb-1">Daily Trend</h3>
      <p className="text-muted text-xs mb-4">Tasks logged per day in selected period</p>

      {loading ? (
        <div className="shimmer h-40 rounded-xl" />
      ) : data.length === 0 ? (
        <div className="flex items-center justify-center h-40 text-muted text-sm">No data for this period</div>
      ) : (
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={data} margin={{ left: 0, right: 8 }}>
            <defs>
              <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#7C5CFC" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#7C5CFC" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" tick={{ fill: '#6e6e85', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#6e6e85', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="count" stroke="#7C5CFC" strokeWidth={2}
              fill="url(#trendGrad)" dot={false} activeDot={{ r: 4, fill: '#7C5CFC' }} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
