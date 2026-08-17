import clsx from 'clsx';
import { CheckCircle, Clock, Loader, Layers } from 'lucide-react';

function Card({ label, value, sub, icon: Icon, color, loading }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center', color.bg)}>
          <Icon size={16} className={color.icon} />
        </div>
      </div>
      {loading ? (
        <>
          <div className="shimmer h-8 w-16 rounded-lg mb-1" />
          <div className="shimmer h-3 w-24 rounded" />
        </>
      ) : (
        <>
          <div className={clsx('font-display text-3xl font-bold mb-0.5', color.text)}>{value ?? '—'}</div>
          <div className="text-muted text-xs">{label}</div>
          {sub && <div className="text-muted text-[11px] mt-1">{sub}</div>}
        </>
      )}
    </div>
  );
}

export default function MetricCards({ analytics, loading }) {
  const cards = [
    {
      label: 'Total Tasks',
      value: analytics?.total,
      icon:  Layers,
      color: { bg: 'bg-accent/10', icon: 'text-accent', text: 'text-ink' },
    },
    {
      label: 'Completed',
      value: analytics?.completed,
      sub:   analytics?.total ? `${Math.round((analytics.completed / analytics.total) * 100)}% completion rate` : undefined,
      icon:  CheckCircle,
      color: { bg: 'bg-emerald-500/10', icon: 'text-emerald-400', text: 'text-emerald-400' },
    },
    {
      label: 'In Progress',
      value: analytics?.inProgress,
      icon:  Loader,
      color: { bg: 'bg-blue-500/10', icon: 'text-blue-400', text: 'text-blue-400' },
    },
    {
      label: 'Pending Approval',
      value: analytics?.approval,
      icon:  Clock,
      color: { bg: 'bg-violet-500/10', icon: 'text-violet-400', text: 'text-violet-400' },
    },
    {
      label: 'Avg Tasks / Day',
      value: analytics?.avgPerDay,
      icon:  Layers,
      color: { bg: 'bg-amber-500/10', icon: 'text-amber-400', text: 'text-amber-400' },
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map(c => <Card key={c.label} {...c} loading={loading} />)}
    </div>
  );
}
