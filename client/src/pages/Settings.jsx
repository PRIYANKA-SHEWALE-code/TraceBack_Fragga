import Badge from '../components/Badge';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';

export default function Settings() {
  const { user, logout } = useAuth();
  const rows = [['Name', user.name], ['Email', user.email], ['Member since', formatDate(user.createdAt)]];
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Settings</h1>
        <p className="text-sm text-slate-400">Your account</p>
      </div>
      <div className="card divide-y divide-white/10">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between px-5 py-4 text-sm"><span className="text-slate-400">{k}</span><span className="text-white">{v}</span></div>
        ))}
        <div className="flex items-center justify-between px-5 py-4 text-sm"><span className="text-slate-400">Role</span><Badge value={user.role} /></div>
      </div>
      <div className="card flex items-center justify-between p-5">
        <div><p className="font-medium text-white">Sign out</p><p className="text-sm text-slate-400">End your session on this device.</p></div>
        <button className="btn-danger" onClick={logout}>Logout</button>
      </div>
    </div>
  );
}
