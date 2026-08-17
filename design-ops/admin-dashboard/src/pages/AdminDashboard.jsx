import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, startOfMonth } from 'date-fns';
import { ShieldCheck, Users, RefreshCw, LogOut } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { api } from '../api/client.js';
import MetricCards    from '../components/MetricCards.jsx';
import WorkloadChart  from '../components/WorkloadChart.jsx';
import BrandBreakdown from '../components/BrandBreakdown.jsx';
import DailyTrend     from '../components/DailyTrend.jsx';
import FilterPanel    from '../components/FilterPanel.jsx';
import TaskTable      from '../components/TaskTable.jsx';
import MembersPanel   from '../components/MembersPanel.jsx';
import DownloadButton from '../components/DownloadButton.jsx';
import AssigneeDetail from '../components/AssigneeDetail.jsx';

const DEFAULT_FILTERS = {
  brand: '', assignee_email: '', status: '', client_name: '',
  start_date: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
  end_date:   format(new Date(), 'yyyy-MM-dd'),
};

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [filters, setFilters]         = useState(DEFAULT_FILTERS);
  const [membersOpen, setMembersOpen] = useState(false);
  const [tab, setTab]                 = useState('overview');
  const [selectedAssignee, setSelectedAssignee] = useState(null); // name string | null

  // ── Data queries ────────────────────────────────────────────────────────────
  const { data: analyticsData, isLoading: analyticsLoading, refetch: refetchAnalytics, isFetching } = useQuery({
    queryKey: ['admin-analytics', filters],
    queryFn: () => api.getAnalytics({
      brand:          filters.brand          || undefined,
      assignee_email: filters.assignee_email || undefined,
      start_date:     filters.start_date     || undefined,
      end_date:       filters.end_date       || undefined,
    }),
    staleTime: 30_000,
  });

  const { data: tasksData, isLoading: tasksLoading, refetch: refetchTasks } = useQuery({
    queryKey: ['admin-tasks', filters],
    queryFn: () => api.getTasks({
      brand:          filters.brand          || undefined,
      assignee_email: filters.assignee_email || undefined,
      status:         filters.status         || undefined,
      client_name:    filters.client_name    || undefined,
      start_date:     filters.start_date     || undefined,
      end_date:       filters.end_date       || undefined,
    }),
    staleTime: 30_000,
  });

  const { data: brandsData }  = useQuery({ queryKey: ['admin-brands'],  queryFn: api.getBrands,  staleTime: 120_000 });
  const { data: membersData } = useQuery({ queryKey: ['admin-members'], queryFn: api.getMembers, staleTime: 60_000 });

  const analytics = analyticsData || null;
  const tasks     = tasksData?.tasks || [];
  const brands    = brandsData?.brands || [];
  const members   = membersData?.members || [];

  // Derive unique client names from tasks
  const clients = useMemo(() => {
    return [...new Set(tasks.map(t => t.client).filter(Boolean))].sort();
  }, [tasks]);

  function refetchAll() { refetchAnalytics(); refetchTasks(); }

  const activeFilters = [
    filters.brand          && `Brand: ${filters.brand}`,
    filters.assignee_email && `Assignee: ${members.find(m => m.email === filters.assignee_email)?.name || filters.assignee_email}`,
    filters.client_name    && `Client: ${filters.client_name}`,
    filters.status         && `Status: ${filters.status}`,
  ].filter(Boolean);

  // ── Assignee detail view ────────────────────────────────────────────────────
  if (selectedAssignee) {
    return (
      <AssigneeDetail
        assigneeName={selectedAssignee}
        initialStartDate={filters.start_date}
        initialEndDate={filters.end_date}
        onBack={() => setSelectedAssignee(null)}
      />
    );
  }

  // ── Main dashboard ──────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <header className="bg-surface/90 backdrop-blur-md border-b border-border sticky top-0 z-20">
        <div className="max-w-[1400px] mx-auto px-6 py-3.5 flex items-center gap-4">
          <div className="flex items-center gap-2.5 mr-2">
            <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/30 flex items-center justify-center flex-shrink-0">
              <ShieldCheck size={15} className="text-accent" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-ink leading-tight">Design Ops</div>
              <div className="text-[10px] text-muted leading-tight">Admin Console</div>
            </div>
          </div>

          <div className="flex items-center bg-card border border-border rounded-xl p-1 gap-0.5">
            {[{ key: 'overview', label: 'Overview' }, { key: 'tasks', label: 'Task Log' }].map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={clsx('text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-150',
                  tab === t.key ? 'bg-accent/20 text-accent-light' : 'text-muted hover:text-ink')}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1" />

          {activeFilters.length > 0 && (
            <div className="hidden lg:flex items-center gap-1.5">
              {activeFilters.map(f => (
                <span key={f} className="text-[11px] bg-accent/10 text-accent border border-accent/20 px-2.5 py-1 rounded-full">{f}</span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button onClick={refetchAll} disabled={isFetching}
              className="p-2 hover:bg-white/5 rounded-xl text-muted hover:text-ink transition-all" title="Refresh">
              <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            </button>
            <button onClick={() => setMembersOpen(true)} className="btn-ghost !py-1.5 text-xs">
              <Users size={13} /> Members
            </button>
            <DownloadButton targetId="export-area" filters={filters} />
            <button onClick={logout}
              className="p-2 hover:bg-white/5 rounded-xl text-muted hover:text-red-400 transition-all" title="Sign out">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1400px] mx-auto w-full px-6 py-6 space-y-6">
        <FilterPanel
          filters={filters}
          onChange={setFilters}
          brands={brands}
          members={members}
          clients={clients}
        />

        <div id="export-area" className="space-y-6">
          {tab === 'overview' && (
            <>
              <MetricCards analytics={analytics} loading={analyticsLoading} />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <WorkloadChart
                    analytics={analytics}
                    loading={analyticsLoading}
                    onAssigneeClick={setSelectedAssignee}
                  />
                </div>
                <BrandBreakdown analytics={analytics} loading={analyticsLoading} />
              </div>

              <DailyTrend analytics={analytics} loading={analyticsLoading} />

              {analytics?.byType && Object.keys(analytics.byType).length > 0 && (
                <div className="card p-6">
                  <h3 className="font-display text-base font-semibold text-ink mb-4">Task Types</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {Object.entries(analytics.byType).sort(([,a],[,b]) => b - a).map(([type, count]) => (
                      <div key={type} className="bg-white/[0.03] border border-border rounded-xl p-3 text-center hover:border-border-light transition-all">
                        <div className="font-display text-xl font-bold text-ink mb-1">{count}</div>
                        <div className="text-muted text-xs truncate" title={type}>{type || 'Other'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'tasks' && (
            <TaskTable
              tasks={tasks}
              loading={tasksLoading}
              onAssigneeClick={setSelectedAssignee}
            />
          )}
        </div>
      </main>

      <MembersPanel open={membersOpen} onClose={() => setMembersOpen(false)} />
    </div>
  );
}
