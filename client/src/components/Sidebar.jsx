import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/', label: 'Overview', icon: '▦', end: true },
  { to: '/investigations', label: 'Investigations', icon: '☰' },
  { to: '/analytics', label: 'Analytics', icon: '◔' },
  { to: '/settings', label: 'Settings', icon: '⚙' },
];

export default function Sidebar({ open, onClose }) {
  const { logout } = useAuth();
  const item = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-brand/15 text-white ring-1 ring-brand/40' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`;

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-navy-900 p-4 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-8 px-2 pt-2 text-2xl font-bold text-white">
          Trace<span className="text-brand">Back</span>
          <p className="text-xs font-normal text-slate-500">Digital Investigation Platform</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Main navigation">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={item} onClick={onClose}>
              <span className="w-5 text-center">{l.icon}</span>{l.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={logout} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-300">
          <span className="w-5 text-center">⏻</span>Logout
        </button>
      </aside>
    </>
  );
}
