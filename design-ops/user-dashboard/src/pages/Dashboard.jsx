import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Routes, Route } from 'react-router-dom';
import { Plus, RefreshCw, AlertTriangle } from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';
import clsx from 'clsx';
import Sidebar from '../components/Sidebar.jsx';
import TaskCard from '../components/TaskCard.jsx';
import AddTaskPanel from '../components/AddTaskPanel.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../hooks/useAuth.jsx';

const STATUS_FILTERS = [
  { label: 'All',         value: '' },
  { label: 'Pending',     value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Approval',    value: 'approval' },
  { label: 'On Hold',     value: 'on_hold' },
  { label: 'Completed',   value: 'completed' },
];

function groupByDay(tasks) {
  const groups = {};
  for (const t of tasks) {
    const d = t.date?.slice(0, 10) || t.created_at?.slice(0, 10) || 'unknown';
    if (!groups[d]) groups[d] = [];
    groups[d].push(t);
  }
  return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
}

function dayLabel(dateStr) {
  if (!dateStr || dateStr === 'unknown') return 'Unknown date';
  const d = new Date(dateStr + 'T12:00:00');
  if (isToday(d))     return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'EEEE, dd MMM yyyy');
}

function FilterPill({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'flex-shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border transition-all duration-150',
        active
          ? 'bg-accent/20 border-accent/50 text-accent-light'
          : 'border-border text-muted hover:text-ink hover:border-border/80',
      )}
    >
      {label}
    </button>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
      <div className="flex gap-2">
        <div className="shimmer h-4 w-16 rounded-full" />
        <div className="shimmer h-4 w-24 rounded-full" />
      </div>
      <div className="shimmer h-4 w-3/4 rounded-lg" />
      <div className="shimmer h-3 w-1/2 rounded-lg" />
    </div>
  );
}

function EmptyState({ hasFilters }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-4">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect x="4" y="6"  width="20" height="3" rx="1.5" fill="#7C5CFC" opacity="0.4"/>
          <rect x="4" y="12" width="20" height="3" rx="1.5" fill="#7C5CFC" opacity="0.6"/>
          <rect x="4" y="18" width="12" height="3" rx="1.5" fill="#7C5CFC" opacity="0.4"/>
        </svg>
      </div>
      <p className="text-ink font-medium mb-1">
        {hasFilters ? 'No tasks match your filters' : 'No tasks this week'}
      </p>
      <p className="text-muted text-sm">
        {hasFilters ? 'Try clearing the filters' : 'Log your first task to get started'}
      </p>
    </div>
  );
}

function MyTasks() {
  const { user } = useAuth();
  const [panelOpen, setPanelOpen]         = useState(false);
  const [statusFilter, setStatusFilter]   = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['tasks', statusFilter],
    queryFn: () => api.getTasks({ days: 7, ...(statusFilter ? { status: statusFilter } : {}) }),
    refetchInterval: 60_000,
  });

  const allTasks = data?.tasks || [];

  // Unique assignee names derived from tasks
  const assigneeOptions = useMemo(() => {
    const names = [...new Set(allTasks.map(t => t.assignee_name).filter(Boolean))].sort();
    return names;
  }, [allTasks]);

  // Apply assignee filter client-side
  const tasks = useMemo(() => {
    if (!assigneeFilter) return allTasks;
    return allTasks.filter(t => t.assignee_name === assigneeFilter);
  }, [allTasks, assigneeFilter]);

  const vagueTasks = tasks.filter(t => (t.task_description?.length || 0) < 20);
  const grouped    = groupByDay(tasks);

  // Stats
  const totalQty = allTasks.reduce((sum, t) => sum + (parseInt(t.qty, 10) || 0), 0);
  const myTasks  = allTasks.filter(t => t.assignee_email?.toLowerCase() === user?.email?.toLowerCase());
  const stats = [
    { label: 'Total Tasks',   val: allTasks.length,                        color: 'text-ink' },
    { label: 'Total Qty',     val: totalQty,                               color: 'text-accent-light' },
    { label: 'My Tasks',      val: myTasks.length,                         color: 'text-blue-400' },
    { label: 'Pending Approval', val: allTasks.filter(t => t.status === 'approval').length, color: 'text-violet-400' },
  ];

  return (
    <div className="flex-1 flex flex-col">
      {/* ── Top bar ── */}
      <header className="bg-surface/80 backdrop-blur-md border-b border-border sticky top-0 z-10">
        <div className="px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-ink">
              Hey, {user?.name?.split(' ')[0]} 👋
            </h1>
            <p className="text-muted text-sm">Last 7 days · {allTasks.length} tasks</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()} disabled={isFetching}
              className="p-2 hover:bg-white/5 rounded-xl text-muted hover:text-ink transition-all"
              title="Refresh"
            >
              <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} />
            </button>
            <button onClick={() => setPanelOpen(true)} className="btn-primary">
              <Plus size={15} />
              Log Task
            </button>
          </div>
        </div>

        {/* ── Filter bar: status pills + assignee dropdown ── */}
        <div className="px-8 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {/* Status pills */}
          {STATUS_FILTERS.map(f => (
            <FilterPill
              key={f.value}
              label={f.label}
              active={statusFilter === f.value}
              onClick={() => setStatusFilter(f.value)}
            />
          ))}

          {/* Divider */}
          <div className="h-4 w-px bg-border flex-shrink-0 mx-1" />

          {/* Assignee dropdown styled as a pill */}
          <div className="relative flex-shrink-0">
            <select
              value={assigneeFilter}
              onChange={e => setAssigneeFilter(e.target.value)}
              className={clsx(
                'text-xs font-medium pl-3 pr-7 py-1.5 rounded-full border transition-all duration-150 appearance-none cursor-pointer bg-transparent outline-none',
                assigneeFilter
                  ? 'bg-blue-500/10 border-blue-500/40 text-blue-300'
                  : 'border-border text-muted hover:text-ink hover:border-border/80',
              )}
            >
              <option value="">Everyone</option>
              {assigneeOptions.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
            {/* Chevron icon */}
            <svg className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted" width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
      </header>

      <div className="flex-1 px-8 py-6 overflow-y-auto">
        {/* Vague task alert */}
        {vagueTasks.length > 0 && (
          <div className="flex items-start gap-3 bg-red-500/[0.08] border border-red-500/20 rounded-2xl p-4 mb-6">
            <AlertTriangle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-red-400 font-medium text-sm">
                {vagueTasks.length} task{vagueTasks.length > 1 ? 's need' : ' needs'} a better description
              </p>
              <p className="text-muted text-xs mt-0.5">Update the description to at least 20 characters.</p>
            </div>
          </div>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-3 mb-8">
          {stats.map(s => (
            <div key={s.label} className="bg-card border border-border rounded-2xl p-4 text-center">
              <div className={clsx('font-display text-2xl font-bold', s.color)}>{s.val}</div>
              <div className="text-muted text-xs mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Task groups */}
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState hasFilters={!!(statusFilter || assigneeFilter)} />
        ) : (
          <div className="space-y-8 animate-stagger">
            {grouped.map(([day, dayTasks]) => (
              <div key={day}>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">
                    {dayLabel(day)}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted">{dayTasks.length} task{dayTasks.length !== 1 ? 's' : ''}</span>
                </div>
                <div className="space-y-3">
                  {dayTasks.map(t => <TaskCard key={t.id} task={t} />)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AddTaskPanel open={panelOpen} onClose={() => setPanelOpen(false)} />
    </div>
  );
}

function History() {
  const [assigneeFilter, setAssigneeFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['tasks-history'],
    queryFn: () => api.getTasks({ days: 30 }),
  });

  const allTasks = data?.tasks || [];

  const assigneeOptions = useMemo(() => {
    return [...new Set(allTasks.map(t => t.assignee_name).filter(Boolean))].sort();
  }, [allTasks]);

  const tasks = useMemo(() => {
    if (!assigneeFilter) return allTasks;
    return allTasks.filter(t => t.assignee_name === assigneeFilter);
  }, [allTasks, assigneeFilter]);

  const grouped = groupByDay(tasks);

  return (
    <div className="flex-1 flex flex-col">
      <header className="bg-surface/80 backdrop-blur-md border-b border-border sticky top-0 z-10">
        <div className="px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-ink">History</h1>
            <p className="text-muted text-sm">Last 30 days · {allTasks.length} tasks</p>
          </div>
        </div>
        <div className="px-8 pb-3 flex items-center gap-2">
          <div className="relative flex-shrink-0">
            <select
              value={assigneeFilter}
              onChange={e => setAssigneeFilter(e.target.value)}
              className={clsx(
                'text-xs font-medium pl-3 pr-7 py-1.5 rounded-full border transition-all appearance-none cursor-pointer bg-transparent outline-none',
                assigneeFilter
                  ? 'bg-blue-500/10 border-blue-500/40 text-blue-300'
                  : 'border-border text-muted hover:text-ink',
              )}
            >
              <option value="">Everyone</option>
              {assigneeOptions.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
            <svg className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted" width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
      </header>

      <div className="flex-1 px-8 py-6 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-3">{[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : tasks.length === 0 ? (
          <EmptyState hasFilters={!!assigneeFilter} />
        ) : (
          <div className="space-y-8 animate-stagger">
            {grouped.map(([day, dayTasks]) => (
              <div key={day}>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">{dayLabel(day)}</span>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted">{dayTasks.length}</span>
                </div>
                <div className="space-y-3">
                  {dayTasks.map(t => <TaskCard key={t.id} task={t} />)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar />
      <main className="flex-1 ml-[220px] flex flex-col min-h-screen">
        <Routes>
          <Route path="/"        element={<MyTasks />} />
          <Route path="/history" element={<History />} />
        </Routes>
      </main>
    </div>
  );
}
