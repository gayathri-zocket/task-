import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { api } from '../api/client.js';

const STATUSES = ['pending','in_progress','approval','on_hold','completed'];

const STATUS_COLOR = {
  pending:     'text-zinc-400 bg-zinc-400/10 border-zinc-400/20',
  in_progress: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  approval:    'text-violet-400 bg-violet-400/10 border-violet-400/20',
  on_hold:     'text-amber-400 bg-amber-400/10 border-amber-400/20',
  completed:   'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
};

function sort(tasks, key, dir) {
  return [...tasks].sort((a, b) => {
    const av = a[key] ?? '', bv = b[key] ?? '';
    return dir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
  });
}

export default function TaskTable({ tasks, loading, onAssigneeClick }) {
  const qc = useQueryClient();
  const [sortKey, setSortKey] = useState('date');
  const [sortDir, setSortDir] = useState('desc');

  const update = useMutation({
    mutationFn: ({ id, data }) => api.updateTask(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-tasks'] }),
  });

  const remove = useMutation({
    mutationFn: api.deleteTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-tasks'] }),
  });

  function toggleSort(key) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  }

  const sorted = sort(tasks, sortKey, sortDir);

  function SortIcon({ k }) {
    if (sortKey !== k) return <ChevronUp size={12} className="text-muted/30" />;
    return sortDir === 'asc' ? <ChevronUp size={12} className="text-accent" /> : <ChevronDown size={12} className="text-accent" />;
  }

  function Th({ k, label }) {
    return (
      <th onClick={() => toggleSort(k)}
        className="px-4 py-3 text-left text-xs font-medium text-muted cursor-pointer hover:text-ink select-none">
        <span className="flex items-center gap-1">{label} <SortIcon k={k} /></span>
      </th>
    );
  }

  if (loading) return (
    <div className="card p-6 space-y-3">
      {[...Array(5)].map((_, i) => <div key={i} className="shimmer h-10 rounded-lg" />)}
    </div>
  );

  return (
    <div className="card overflow-hidden">
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <h3 className="font-display text-base font-semibold text-ink">Task Log</h3>
        <span className="text-muted text-xs">{tasks.length} tasks</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-white/[0.02] border-b border-border">
            <tr>
              <Th k="date"             label="Date" />
              <Th k="brand"            label="Brand" />
              <Th k="client"           label="Client" />
              <Th k="task_type"        label="Type" />
              <Th k="task_description" label="Description" />
              <Th k="qty"              label="Qty" />
              <Th k="assignee_name"    label="Assignee" />
              <Th k="status"           label="Status" />
              <th className="px-4 py-3 text-left text-xs font-medium text-muted">Source</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sorted.length === 0 ? (
              <tr><td colSpan={10} className="px-6 py-12 text-center text-muted text-sm">No tasks match the current filters</td></tr>
            ) : sorted.map(t => (
              <tr key={t.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{t.date}</td>
                <td className="px-4 py-3 text-xs text-ink">{t.brand || '—'}</td>
                <td className="px-4 py-3 text-xs text-ink">{t.client || '—'}</td>
                <td className="px-4 py-3 text-xs text-muted">{t.task_type || '—'}</td>
                <td className="px-4 py-3 text-xs text-ink max-w-[200px]">
                  <span className="truncate block" title={t.task_description}>{t.task_description || '—'}</span>
                </td>
                <td className="px-4 py-3 text-xs text-muted text-center">{t.qty || '—'}</td>
                <td className="px-4 py-3 text-xs whitespace-nowrap">
                  {t.assignee_name ? (
                    <button
                      onClick={() => onAssigneeClick?.(t.assignee_name)}
                      className="text-accent-light hover:text-accent underline decoration-accent/30 hover:decoration-accent transition-all"
                    >
                      {t.assignee_name}
                    </button>
                  ) : (
                    <span className="text-muted">{t.assignee_email || '—'}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={t.status}
                    onChange={e => update.mutate({ id: t.id, data: { status: e.target.value } })}
                    className={clsx('text-xs border rounded-full px-2 py-0.5 bg-transparent cursor-pointer outline-none', STATUS_COLOR[t.status])}>
                    {STATUSES.map(s => <option key={s} value={s} className="bg-card text-ink">{s.replace('_',' ')}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  {t.source === 'slack' && (
                    <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">Slack</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => { if (confirm('Delete this task?')) remove.mutate(t.id); }}
                    className="p-1.5 text-muted hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
