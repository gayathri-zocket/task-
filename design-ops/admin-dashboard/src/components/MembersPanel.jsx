import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X, Trash2, UserPlus } from 'lucide-react';
import { api } from '../api/client.js';

const EMPTY = { name: '', email: '', role: 'member' };

export default function MembersPanel({ open, onClose }) {
  const qc = useQueryClient();
  const [form, setForm]   = useState(EMPTY);
  const [error, setError] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-members'],
    queryFn: api.getMembers,
    enabled: open,
  });
  const members = data?.members || [];

  const add = useMutation({
    mutationFn: api.addMember,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-members'] }); setForm(EMPTY); setError(''); },
    onError: (err) => setError(err.message),
  });

  const remove = useMutation({
    mutationFn: api.removeMember,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-members'] }),
  });

  function set(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })); }

  function handleAdd(e) {
    e.preventDefault();
    if (!form.name || !form.email) { setError('Name and email required'); return; }
    add.mutate(form);
  }

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-surface border-l border-border z-50 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-display text-base font-semibold text-ink">Team Members</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-white/5 rounded-lg text-muted hover:text-ink transition-all">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Add form */}
          <div className="px-6 py-4 border-b border-border">
            <p className="text-xs font-medium text-muted mb-3 flex items-center gap-1.5"><UserPlus size={13} /> Add member</p>
            <form onSubmit={handleAdd} className="space-y-2.5">
              <input className="input w-full" placeholder="Full name" value={form.name} onChange={set('name')} />
              <input type="email" className="input w-full" placeholder="Email" value={form.email} onChange={set('email')} />
              <select className="input w-full" value={form.role} onChange={set('role')}>
                <option value="member">Member</option>
                <option value="lead">Lead</option>
                <option value="admin">Admin</option>
              </select>
              {error && <p className="text-red-400 text-xs">{error}</p>}
              <button type="submit" disabled={add.isPending} className="btn-primary w-full justify-center">
                {add.isPending ? 'Adding…' : 'Add Member'}
              </button>
            </form>
          </div>

          {/* Member list */}
          <div className="px-6 py-4 space-y-2">
            <p className="text-xs font-medium text-muted mb-3">{members.length} members</p>
            {members.map(m => (
              <div key={m.id} className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl">
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-accent text-xs font-bold">{m.name?.[0]?.toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-ink truncate">{m.name}</div>
                  <div className="text-xs text-muted truncate">{m.email}</div>
                </div>
                <span className="text-[10px] text-muted bg-white/5 border border-border px-2 py-0.5 rounded-full capitalize">{m.role}</span>
                <button onClick={() => { if (confirm(`Remove ${m.name}?`)) remove.mutate(m.id); }}
                  className="p-1.5 text-muted hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            {members.length === 0 && <p className="text-muted text-sm text-center py-8">No members yet</p>}
          </div>
        </div>
      </div>
    </>
  );
}
