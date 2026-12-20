import { STATUSES } from '../utils/constants';

// Shows the lifecycle Draft → … → Closed with the current step highlighted.
export default function StatusStepper({ status }) {
  const current = STATUSES.indexOf(status);
  return (
    <ol className="flex flex-wrap items-center gap-2 text-xs" aria-label="Investigation lifecycle">
      {STATUSES.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 ring-1 ring-inset ${i < current ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
            : i === current ? 'bg-brand/20 text-white ring-brand/60' : 'bg-white/5 text-slate-500 ring-white/10'}`}>
            {i < current ? '✓ ' : ''}{s}
          </span>
          {i < STATUSES.length - 1 && <span className="text-slate-600">→</span>}
        </li>
      ))}
    </ol>
  );
}
