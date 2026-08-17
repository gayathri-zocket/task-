import { format, subDays, startOfMonth } from 'date-fns';

const QUICK_RANGES = [
  { label: 'Today',      start: () => format(new Date(), 'yyyy-MM-dd'),             end: () => format(new Date(), 'yyyy-MM-dd') },
  { label: 'Last 7d',   start: () => format(subDays(new Date(), 7), 'yyyy-MM-dd'), end: () => format(new Date(), 'yyyy-MM-dd') },
  { label: 'Last 30d',  start: () => format(subDays(new Date(), 30), 'yyyy-MM-dd'),end: () => format(new Date(), 'yyyy-MM-dd') },
  { label: 'This Month',start: () => format(startOfMonth(new Date()), 'yyyy-MM-dd'),end: () => format(new Date(), 'yyyy-MM-dd') },
];

const STATUSES = ['pending','in_progress','approval','on_hold','completed'];

export default function FilterPanel({ filters, onChange, brands, members, clients = [] }) {
  function set(k) { return e => onChange(f => ({ ...f, [k]: e.target.value })); }

  function applyRange(r) {
    onChange(f => ({ ...f, start_date: r.start(), end_date: r.end() }));
  }

  function reset() {
    onChange({
      brand: '', assignee_email: '', status: '', client_name: '',
      start_date: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
      end_date:   format(new Date(), 'yyyy-MM-dd'),
    });
  }

  const selectClass = 'input text-sm w-full';

  return (
    <div className="card p-4 space-y-3">
      {/* Quick ranges */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted font-medium">Quick:</span>
        {QUICK_RANGES.map(r => (
          <button key={r.label} onClick={() => applyRange(r)}
            className="text-xs px-3 py-1.5 rounded-lg border border-border text-muted hover:text-ink hover:border-border-light transition-all">
            {r.label}
          </button>
        ))}
        <button onClick={reset} className="text-xs px-3 py-1.5 rounded-lg text-muted hover:text-red-400 transition-all ml-auto">
          Reset
        </button>
      </div>

      {/* Filter row — 7 cols: brand, member, client, status, date×2 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        <select className={selectClass} value={filters.brand} onChange={set('brand')}>
          <option value="">All brands</option>
          {brands.map(b => <option key={b} value={b}>{b}</option>)}
        </select>

        <select className={selectClass} value={filters.assignee_email} onChange={set('assignee_email')}>
          <option value="">All members</option>
          {members.map(m => <option key={m.email} value={m.email}>{m.name}</option>)}
        </select>

        <select className={selectClass} value={filters.client_name} onChange={set('client_name')}>
          <option value="">All clients</option>
          {clients.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <select className={selectClass} value={filters.status} onChange={set('status')}>
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>

        <input type="date" className={selectClass} value={filters.start_date} onChange={set('start_date')} />
        <input type="date" className={selectClass} value={filters.end_date}   onChange={set('end_date')} />
      </div>
    </div>
  );
}
