import { NavLink } from 'react-router-dom';
import { LayoutDashboard, History, LogOut } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../hooks/useAuth.jsx';

export default function Sidebar() {
  const { user, logout } = useAuth();

  const links = [
    { to: '/',        label: 'My Tasks', icon: LayoutDashboard, end: true },
    { to: '/history', label: 'History',  icon: History },
  ];

  return (
    <aside className="w-[220px] fixed top-0 left-0 h-screen bg-surface border-r border-border flex flex-col z-30">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/30 flex items-center justify-center flex-shrink-0">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="2" width="12" height="2" rx="1" fill="#7C5CFC" opacity="0.5"/>
              <rect x="1" y="6" width="12" height="2" rx="1" fill="#7C5CFC" opacity="0.75"/>
              <rect x="1" y="10" width="7" height="2" rx="1" fill="#7C5CFC"/>
            </svg>
          </div>
          <div>
            <div className="font-display text-sm font-bold text-ink leading-tight">Design Ops</div>
            <div className="text-[10px] text-muted leading-tight">Task Tracker</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => clsx(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
              isActive
                ? 'bg-accent/15 text-accent-light'
                : 'text-muted hover:text-ink hover:bg-white/5',
            )}>
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-border">
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl">
          <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
            <span className="text-accent text-xs font-bold">{user?.name?.[0]?.toUpperCase()}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-ink truncate">{user?.name}</div>
            <div className="text-[10px] text-muted truncate">{user?.email}</div>
          </div>
          <button onClick={logout} className="p-1.5 hover:bg-white/5 rounded-lg text-muted hover:text-red-400 transition-all" title="Sign out">
            <LogOut size={13} />
          </button>
        </div>
      </div>
    </aside>
  );
}
