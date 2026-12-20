const COLORS = {
  // status
  Draft: 'bg-slate-500/20 text-slate-300 ring-slate-500/40',
  Investigating: 'bg-blue-500/20 text-blue-300 ring-blue-500/40',
  'Root Cause Identified': 'bg-violet-500/20 text-violet-300 ring-violet-500/40',
  Resolved: 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/40',
  Closed: 'bg-zinc-500/20 text-zinc-300 ring-zinc-500/40',
  // priority / severity
  Low: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  Medium: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  High: 'bg-orange-500/20 text-orange-300 ring-orange-500/40',
  Critical: 'bg-red-500/20 text-red-300 ring-red-500/40',
  // hypothesis
  Proposed: 'bg-slate-500/20 text-slate-300 ring-slate-500/40',
  'Under Investigation': 'bg-blue-500/20 text-blue-300 ring-blue-500/40',
  Confirmed: 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/40',
  Rejected: 'bg-red-500/15 text-red-300 ring-red-500/30',
  // verification
  Passed: 'bg-emerald-500/20 text-emerald-300 ring-emerald-500/40',
  Partial: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  Failed: 'bg-red-500/20 text-red-300 ring-red-500/40',
  // roles / generic
  Admin: 'bg-violet-500/20 text-violet-300 ring-violet-500/40',
  Member: 'bg-blue-500/20 text-blue-300 ring-blue-500/40',
};

export default function Badge({ value, className = '' }) {
  if (!value) return null;
  const color = COLORS[value] || 'bg-slate-500/20 text-slate-300 ring-slate-500/40';
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${color} ${className}`}>
      {value}
    </span>
  );
}
