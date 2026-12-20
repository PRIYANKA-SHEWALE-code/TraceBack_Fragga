import { useAuth } from '../context/AuthContext';
import Badge from './Badge';

export default function Navbar({ onMenu }) {
  const { user } = useAuth();
  return (
    <header className="flex h-16 items-center justify-between border-b border-white/10 bg-navy-900/80 px-4 backdrop-blur sm:px-6">
      <button className="btn-ghost lg:hidden" onClick={onMenu} aria-label="Open menu">☰</button>
      <div className="hidden lg:block" />
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-medium text-white">{user?.name}</p>
          <p className="text-xs text-slate-500">{user?.email}</p>
        </div>
        <Badge value={user?.role} />
      </div>
    </header>
  );
}
