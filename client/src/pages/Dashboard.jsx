import { Link } from 'react-router-dom';
import { Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import TimelineItem from '../components/TimelineItem';
import useFetch from '../hooks/useFetch';
import { getDashboardStats } from '../services/investigationService';
import { CHART_COLORS } from '../utils/constants';

const tooltipStyle = { background: '#1a1442', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#e2e8f0' };

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(getDashboardStats);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  const statusData = data.statusDistribution.filter((s) => s.count > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Overview</h1>
          <p className="text-sm text-slate-400">Live summary of all investigations</p>
        </div>
        <Link to="/investigations/new" className="btn-primary">+ New investigation</Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total" value={data.total} />
        <StatCard label="Open" value={data.open} accent="text-brand" hint="Not yet resolved" />
        <StatCard label="Under investigation" value={data.underInvestigation} accent="text-brand-violet" />
        <StatCard label="Resolved" value={data.resolved} accent="text-emerald-400" hint="Resolved + closed" />
        <StatCard label="Critical priority" value={data.critical} accent="text-red-400" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-medium text-white">Status distribution</h2>
          {statusData.length === 0 ? <EmptyState title="No data yet" message="Create an investigation to see its status here." /> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusData} dataKey="count" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">
                  {statusData.map((s, i) => <Cell key={s.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-medium text-white">Priority distribution</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.priorityDistribution}>
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
              <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {data.priorityDistribution.map((p) => (
                  <Cell key={p.name} fill={{ Low: '#10b981', Medium: '#f59e0b', High: '#f97316', Critical: '#ef4444' }[p.name]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-4 font-medium text-white">Recent activity</h2>
        {data.recentActivity.length === 0 ? (
          <EmptyState title="No activity yet" message="Actions on investigations will appear here." />
        ) : (
          <ul>
            {data.recentActivity.map((a, i) => (
              <TimelineItem key={a._id} activity={a} showInvestigation last={i === data.recentActivity.length - 1} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
