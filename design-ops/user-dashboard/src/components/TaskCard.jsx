import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Slack } from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { api } from '../api/client.js';

const STATUSES = [
  { value: 'pending',     label: 'Pending',     color: 'text-zinc-400 bg-zinc-400/10 border-zinc-400/20' },
  { value: 'in_progress', label: 'In Progress', color: 'text-blue-400 bg-blue-400/10 border-blue-400/20' },
  { value: 'approval',    label: 'Approval',    color: 'text-violet-400 bg-violet-400/10 border-violet-400/20' },
  { value: 'on_hold',     label: 'On Hold',     color: 'text-amber-400 bg-amber-400/10 border-amber-400/20' },
  { value: 'completed',   label: 'Completed',   color: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' },
];

const TYPE_COLORS = [
  'text-pink-400 bg-pink-400/10 border-pink-400/20',
  'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
  'text-amber-400 bg-amber-400/10 border-amber-400/20',
  'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  'text-orange-400 bg-orange-400/10 border-orange-400/20',
  'text-indigo-400 bg-indigo-400/10 border-indigo-400/20',
  'text-rose-400 bg-rose-400/10 border-rose-400/20',
  'text-teal-400 bg-teal-400/10 border-teal-400/20',
  'text-lime-400 bg-lime-400/10 border-lime-400/20',
];

// Deterministic color per task type string
function typeColor(type = '') {
  let hash = 0;
  for (let i = 0; i < type.length; i++) hash = type.charCodeAt(i) + ((hash << 5) - hash);
  return TYPE_COLORS[Math.abs(hash) % TYPE_COLORS.length];
}

// Initials avatar
function Avatar({ name = '' }) {
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const colors = [
    'bg-violet-500/20 text-violet-300',
    'bg-blue-500/20 text-blue-300',
    'bg-emerald-500/20 text-emerald-300',
    'bg-amber-500/20 text-amber-300',
    'bg-pink-500/20 text-pink-300',
    'bg-cyan-500/20 text-cyan-300',
    'bg-orange-500/20 text-orange-300',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const color = colors[Math.abs(hash) % colors.length];
  return (
    <div className={clsx('w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[9px] font-bold', color)}>
      {initials || '?'}
    </div>
  );
}

function StatusDropdown({ status, onChange }) {
  const [open, setOpen] = useState(false);
  const s = STATUSES.find(x => x.value === status) || STATUSES[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className={clsx('flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border transition-all', s.color)}
      >
        {s.label}
        <ChevronDown size={10} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute top-full right-0 mt-1 bg-card border border-border rounded-xl shadow-xl z-20 py-1 min-w-[140px]">
            {STATUSES.map(opt => (
              <button key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={clsx(
                  'w-full text-left px-3 py-2 text-xs font-medium transition-colors hover:bg-white/5',
                  opt.value === status ? 'text-accent-light' : 'text-muted',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function TaskCard({ task }) {
  const qc      = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [desc, setDesc]       = useState(task.task_description);

  const update = useMutation({
    mutationFn: (data) => api.updateTask(task.id, data),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });

  function handleDescSave() {
    if (desc !== task.task_description) update.mutate({ task_description: desc });
    setEditing(false);
  }

  const isVague = (task.task_description?.length || 0) < 20;

  // Format date
  let dateLabel = '';
  try {
    if (task.date) dateLabel = format(new Date(task.date + 'T12:00:00'), 'dd MMM yyyy');
  } catch { /* ignore */ }

  return (
    <div className={clsx(
      'bg-card border rounded-2xl p-4 transition-all hover:border-border-light',
      isVague ? 'border-red-500/30' : 'border-border',
    )}>
      {/* ── Row 1: Brand + Client + Type + Qty + Slack badge ── */}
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
        {task.source === 'slack' && (
          <span className="text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
            <Slack size={9} /> Slack
          </span>
        )}
      </div>

      {/* ── Row 2: Description + Status dropdown ── */}
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          {editing ? (
            <textarea
              value={desc}
              onChange={e => setDesc(e.target.value)}
              onBlur={handleDescSave}
              autoFocus
              rows={2}
              className="input w-full text-sm resize-none mb-2"
            />
          ) : (
            <p
              onClick={() => setEditing(true)}
              className={clsx(
                'text-sm leading-snug cursor-text hover:text-accent-light transition-colors',
                isVague ? 'text-red-300' : 'text-ink',
              )}
            >
              {task.task_description || <span className="text-muted italic">No description — click to add</span>}
            </p>
          )}
        </div>
        <div className="flex-shrink-0">
          <StatusDropdown status={task.status} onChange={status => update.mutate({ status })} />
        </div>
      </div>

      {/* ── Row 3: Assignee + Date ── */}
      <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-border/50">
        {task.assignee_name ? (
          <div className="flex items-center gap-1.5">
            <Avatar name={task.assignee_name} />
            <span className="text-[11px] text-muted">{task.assignee_name}</span>
          </div>
        ) : (
          <div />
        )}
        {dateLabel && (
          <span className="text-[10px] text-muted/60">{dateLabel}</span>
        )}
      </div>
    </div>
  );
}
