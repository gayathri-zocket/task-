import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar } from 'lucide-react';
import { format, isToday, isYesterday, parseISO } from 'date-fns';
import clsx from 'clsx';
import { api } from '../api/client.js';

const STATUS_COLOR = {
  pending:     'text-zinc-400 bg-zinc-400/10 border-zinc-400/20',
  in_progress: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  approval:    'text-violet-400 bg-violet-400/10 border-violet-400/20',
  on_hold:     'text-amber-400 bg-amber-400/10 border-amber-400/20',
  completed:   'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
};

const TYPE_COLORS = [
  'text-pink-400 bg-pink-400/10 border-pink-400/20',
  'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
  'text-amber-400 bg-amber-400/10 border-amber-400/20',
  'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  'text-orange-400 bg-orange-400/10 border-orange-400/20',
  'text-indigo-400 bg-indigo-400/10 border-indigo-400/20',
  'text-rose-400 bg-rose-400/10 border-rose-400/20',
  'text-teal-400 bg-teal-400/10 border-teal-400/20',
];

function typeColor(type = '') {
  let hash = 0;
  for (let i = 0; i < type.length; i++) hash = type.charCodeAt(i) + ((hash << 5) - hash);
  return TYPE_COLORS[Math.abs(hash) % TYPE_COLORS.length];
}

function dayLabel(dateStr) {
  try {
    const d = parseISO(dateStr);
    if (isToday(d))     return 'Today';
    if (isYesterday(d)) return 'Yesterday';
    return format(d, 'EEEE, dd MMM yyyy');
  } catch { return dateStr; }
}

function groupByDay(tasks) {
  const groups = {};
  for (const t of tasks) {
    const d = t.date?.slice(0, 10) || 'unknown';
    if (!groups[d]) groups[d] = [];
    groups[d].push(t);
  }
  return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
}

function TaskCard({ task }) {
  const statusStyle = STATUS_COLOR[task.status] || STATUS_COLOR.pending;

  return (
    <div className="bg-white/[0.02] border border-border rounded-xl p-4 hover:border-border-light transition-all">
      {/* Top row: badges */}
      <div className="flex items-center flex-wrap gap-1.5 mb-2.5">
        {task.brand && (
          <span className="text-[11px] font-semibold bg-accent/10 text-accent border border-accent/20 px-2 py-0.5 rounded-full">
            {task.brand}
          </span>
        )}
        {task.client && (
          <span className="text-[11px] text-muted bg-white/5 border border-border px-2 py-0.5 rounded-full">
            {task.client}
          </span>
        )}
        {task.task_type && (
          <span className={clsx('text-[11px] font-medium border px-2 py-0.5 rounded-full flex items-center gap-1', typeColor(task.task_type))}>
            {task.task_type}
            {task.qty && <span className="opacity-70">× {task.qty}</span>}
          </span>
        )}
      </div>

      {/* Description + status */}
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-ink leading-snug flex-1">
          {task.task_description || <span className="text-muted italic">No description</span>}
        </p>
        <span className={clsx('text-xs font-medium border px-2.5 py-1 rounded-full flex-shrink-0', statusStyle)}>
          {(task.status || 'pending').replace('_', ' ')}
        </span>
      </div>
    </div>
  );
}

export default function AssigneeDetail({ assigneeName, initialStartDate, initialEndDate, onBack }) {
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate,   setEndDate]   = useState(initialEndDate);

  const { data, isLoading } = useQuery({
    queryKey: ['assignee-detail', assigneeName, startDate, endDate],
    queryFn: () => api.getTasks({
      start_date:     startDate || undefined,
      end_date:       endDate   || undefined,
    }),
    enabled: !!assigneeName,
    staleTime: 30_000,
  });

  // Filter client-side to this assignee
  const allTasks = useMemo(() => {
    const tasks = data?.tasks || [];
    return tasks.filter(t => t.assignee_name === assigneeName);
  }, [data, assigneeName]);

  const grouped = groupByDay(allTasks);

  // Summary by type
  const byType = useMemo(() => {
    const map = {};
    for (const t of allTasks) {
      const type = t.task_type || 'Other';
      map[type] = (map[type] || 0) + 1;
    }
    return Object.entries(map).sort(([,a],[,b]) => b - a);
  }, [allTasks]);

  const totalQty = useMemo(() => {
    return allTasks.reduce((sum, t) => sum + (parseInt(t.qty, 10) || 0), 0);
  }, [allTasks]);

  // Initials avatar
  const initials = assigneeName.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="min-h-screen bg-bg">
      {/* ── Header ── */}
      <header className="bg-surface/90 backdrop-blur-md border-b border-border sticky top-0 z-20">
        <div className="max-w-[1000px] mx-auto px-6 py-4 flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-sm text-muted hover:text-ink transition-all p-2 hover:bg-white/5 rounded-xl"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center flex-shrink-0">
              <span className="text-accent text-sm font-bold">{initials}</span>
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-ink leading-tight">{assigneeName}</h1>
              <p className="text-muted text-xs">{allTasks.length} tasks · {totalQty} total qty</p>
            </div>
          </div>

          <div className="flex-1" />

          {/* Date range picker */}
          <div className="flex items-center gap-2">
            <Calendar size={13} className="text-muted" />
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="input text-xs py-1.5 px-2.5"
            />
            <span className="text-muted text-xs">→</span>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="input text-xs py-1.5 px-2.5"
            />
          </div>
        </div>
      </header>

      <div className="max-w-[1000px] mx-auto px-6 py-6 space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="shimmer h-5 w-40 rounded" />
                <div className="shimmer h-20 rounded-xl" />
                <div className="shimmer h-20 rounded-xl" />
              </div>
            ))}
          </div>
        ) : allTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-ink font-medium mb-1">No tasks in this period</p>
            <p className="text-muted text-sm">Try expanding the date range</p>
          </div>
        ) : (
          <>
            {/* Task groups by day */}
            <div className="space-y-8">
              {grouped.map(([day, dayTasks]) => {
                const dayQty = dayTasks.reduce((sum, t) => sum + (parseInt(t.qty, 10) || 0), 0);
                return (
                  <div key={day}>
                    {/* Day header */}
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-xs font-semibold text-muted uppercase tracking-wider">
                        {dayLabel(day)}
                      </span>
                      <div className="flex-1 h-px bg-border" />
                      <span className="text-xs text-muted">{dayTasks.length} task{dayTasks.length !== 1 ? 's' : ''}</span>
                      {dayQty > 0 && (
                        <span className="text-xs font-medium text-accent-light bg-accent/10 border border-accent/20 px-2 py-0.5 rounded-full">
                          qty {dayQty}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {dayTasks.map(t => <TaskCard key={t.id} task={t} />)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ── Summary ── */}
            <div className="card p-6">
              <h3 className="font-display text-base font-semibold text-ink mb-4">Summary</h3>

              {/* By type */}
              <div className="space-y-2 mb-6">
                {byType.map(([type, count]) => (
                  <div key={type} className="flex items-center gap-3">
                    <span className={clsx('text-xs font-medium border px-2 py-0.5 rounded-full flex-shrink-0', typeColor(type))}>
                      {type}
                    </span>
                    <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent/50 rounded-full"
                        style={{ width: `${(count / allTasks.length) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-ink w-6 text-right">{count}</span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
                <div className="text-center">
                  <div className="font-display text-2xl font-bold text-ink">{allTasks.length}</div>
                  <div className="text-muted text-xs mt-0.5">Total Tasks</div>
                </div>
                <div className="text-center">
                  <div className="font-display text-2xl font-bold text-accent-light">{totalQty}</div>
                  <div className="text-muted text-xs mt-0.5">Total Quantity</div>
                </div>
                <div className="text-center">
                  <div className="font-display text-2xl font-bold text-emerald-400">
                    {allTasks.filter(t => t.status === 'completed').length}
                  </div>
                  <div className="text-muted text-xs mt-0.5">Completed</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
