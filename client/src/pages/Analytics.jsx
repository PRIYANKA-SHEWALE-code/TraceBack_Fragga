import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import useFetch from '../hooks/useFetch';
import { getAnalytics } from '../services/investigationService';
import { CHART_COLORS } from '../utils/constants';

const tip = { contentStyle: { background: '#1a1442', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#e2e8f0' }, cursor: { fill: 'rgba(255,255,255,0.05)' } };
const axis = { stroke: '#64748b', fontSize: 12 };

const Panel = ({ title, children }) => (
  <div className="card p-5"><h2 className="mb-4 font-medium text-white">{title}</h2>{children}</div>
);

export default function Analytics() {
  const { data, loading, error, reload } = useFetch(getAnalytics);
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  const status = data.byStatus.filter((s) => s.count > 0);
  const monthly = data.monthly.map((m) => ({ ...m, label: m.month.slice(2).replace('-', '/') }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Analytics</h1>
        <p className="text-sm text-slate-400">Calculated from your investigations in MongoDB</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Investigations by status">
          {status.length === 0 ? <p className="py-16 text-center text-sm text-slate-500">No data yet</p> : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={status} dataKey="count" nameKey="name" outerRadius={95} stroke="none" label={(e) => e.count}>
                  {status.map((s, i) => <Cell key={s.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip {...tip} /><Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Panel>
        <Panel title="Investigations by priority">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.byPriority}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="name" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...tip} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {data.byPriority.map((p) => <Cell key={p.name} fill={{ Low: '#10b981', Medium: '#f59e0b', High: '#f97316', Critical: '#ef4444' }[p.name]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Investigations by category">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.byCategory} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
              <XAxis type="number" allowDecimals={false} {...axis} /><YAxis type="category" dataKey="name" width={130} {...axis} /><Tooltip {...tip} />
              <Bar dataKey="count" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Monthly trend (last 12 months)">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthly}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="label" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip {...tip} />
              <Line type="monotone" dataKey="count" name="Investigations" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  );
}
