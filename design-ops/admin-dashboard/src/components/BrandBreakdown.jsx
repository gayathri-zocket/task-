import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#7C5CFC', '#a78bfa', '#60a5fa', '#34d399', '#fbbf24', '#f87171', '#e879f9', '#38bdf8'];

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-xl text-xs">
      <p className="text-ink font-medium">{payload[0].name}</p>
      <p className="text-muted">{payload[0].value} tasks</p>
    </div>
  );
}

export default function BrandBreakdown({ analytics, loading }) {
  const data = (analytics?.byBrand || []).slice(0, 8).map(b => ({
    name:  b.brand || 'Unknown',
    value: b.count,
  }));

  return (
    <div className="card p-6 h-full">
      <h3 className="font-display text-base font-semibold text-ink mb-1">By Brand</h3>
      <p className="text-muted text-xs mb-4">Task distribution across brands</p>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="shimmer w-32 h-32 rounded-full" />
        </div>
      ) : data.length === 0 ? (
        <div className="flex items-center justify-center h-40 text-muted text-sm">No data</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
              paddingAngle={3} dataKey="value">
              {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      )}

      {/* Brand list */}
      {data.length > 0 && (
        <div className="space-y-1.5 mt-1">
          {data.map((d, i) => (
            <div key={d.name} className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="text-muted flex-1 truncate">{d.name}</span>
              <span className="text-ink font-medium">{d.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
