import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const ACCENT  = '#7C5CFC';
const OVERLOAD = '#f87171';
const IDLE     = '#6e6e85';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-xl text-xs">
      <p className="text-ink font-medium">{d.name}</p>
      <p className="text-muted">{d.count} tasks</p>
      {d.overloaded && <p className="text-red-400 mt-0.5">⚠ Overloaded</p>}
      {d.idle       && <p className="text-zinc-400 mt-0.5">↓ Idle</p>}
      <p className="text-accent mt-1 text-[10px]">Click to view details</p>
    </div>
  );
}

export default function WorkloadChart({ analytics, loading, onAssigneeClick }) {
  const data = (analytics?.byMember || []).map(m => ({
    name:       m.name || m.email,
    count:      m.count,
    overloaded: analytics.overloaded?.includes(m.email),
    idle:       analytics.idle?.includes(m.email),
  }));

  function handleBarClick(payload) {
    if (payload?.activePayload?.[0]?.payload?.name) {
      onAssigneeClick?.(payload.activePayload[0].payload.name);
    }
  }

  return (
    <div className="card p-6 h-full">
      <h3 className="font-display text-base font-semibold text-ink mb-1">Team Workload</h3>
      <p className="text-muted text-xs mb-4">
        Tasks per team member · <span className="text-accent/70">click a bar to drill in</span>
      </p>

      {loading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => <div key={i} className="shimmer h-8 rounded-lg" />)}
        </div>
      ) : data.length === 0 ? (
        <div className="flex items-center justify-center h-40 text-muted text-sm">No data</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: 8, right: 8 }}
            onClick={handleBarClick}
            style={{ cursor: 'pointer' }}
          >
            <XAxis type="number" tick={{ fill: '#6e6e85', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis
              type="category"
              dataKey="name"
              width={90}
              tick={({ x, y, payload }) => (
                <text
                  x={x}
                  y={y}
                  dy={4}
                  textAnchor="end"
                  fill="#eeeef5"
                  fontSize={11}
                  style={{ cursor: 'pointer', textDecoration: 'underline', textDecorationColor: '#7C5CFC55' }}
                  onClick={() => onAssigneeClick?.(payload.value)}
                >
                  {payload.value}
                </text>
              )}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
            <Bar dataKey="count" radius={[0, 6, 6, 0]}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.overloaded ? OVERLOAD : d.idle ? IDLE : ACCENT} fillOpacity={d.idle ? 0.5 : 0.85} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}

      {data.length > 0 && (
        <div className="flex items-center gap-4 mt-2">
          <span className="flex items-center gap-1.5 text-[11px] text-muted"><span className="w-2.5 h-2.5 rounded-sm bg-accent/80 inline-block" /> Normal</span>
          <span className="flex items-center gap-1.5 text-[11px] text-muted"><span className="w-2.5 h-2.5 rounded-sm bg-red-400 inline-block" /> Overloaded (2× avg)</span>
          <span className="flex items-center gap-1.5 text-[11px] text-muted"><span className="w-2.5 h-2.5 rounded-sm bg-zinc-500 inline-block" /> Idle (&lt;30% avg)</span>
        </div>
      )}
    </div>
  );
}
