import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { api } from '../api/client.js';

const EMPTY = { brand: '', client: '', task_type: '', task_description: '', qty: '' };

export default function AddTaskPanel({ open, onClose }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const qc = useQueryClient();

  const create = useMutation({
    mutationFn: api.createTask,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      setForm(EMPTY);
      onClose();
    },
    onError: (err) => setError(err.message),
  });

  function set(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })); }

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.task_description.length < 5) {
      setError('Please add a description (at least 5 characters).');
      return;
    }
    create.mutate(form);
  }

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />

      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-surface border-l border-border z-50 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-display text-base font-semibold text-ink">Log a Task</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-white/5 rounded-lg text-muted hover:text-ink transition-all">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Brand</label>
            <input className="input w-full" placeholder="e.g. Nike" value={form.brand} onChange={set('brand')} />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Client</label>
            <input className="input w-full" placeholder="Client name" value={form.client} onChange={set('client')} />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Task Type</label>
            <input className="input w-full" placeholder="e.g. Banner, Video, Social" value={form.task_type} onChange={set('task_type')} />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Description <span className="text-red-400">*</span></label>
            <textarea
              className="input w-full resize-none"
              placeholder="Describe the task in detail (min. 20 chars recommended)"
              rows={3}
              value={form.task_description}
              onChange={set('task_description')}
              required
            />
            <p className="text-[11px] text-muted mt-1">{form.task_description.length} chars</p>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Quantity</label>
            <input className="input w-full" placeholder="e.g. 3" type="number" min="1" value={form.qty} onChange={set('qty')} />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}
        </form>

        <div className="px-6 py-4 border-t border-border">
          <button
            onClick={handleSubmit}
            disabled={create.isPending}
            className="btn-primary w-full justify-center">
            {create.isPending ? 'Logging…' : 'Log Task'}
          </button>
        </div>
      </div>
    </>
  );
}
