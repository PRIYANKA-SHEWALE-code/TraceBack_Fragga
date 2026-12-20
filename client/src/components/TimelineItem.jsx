import { formatDateTime } from '../utils/format';

const ICONS = {
  'Investigation created': '＋', 'Investigation updated': '✎', 'Status changed': '⇄',
  'Evidence added': '◎', 'Evidence updated': '✎', 'Evidence removed': '✕',
  'Hypothesis created': '?', 'Hypothesis updated': '✎', 'Hypothesis status changed': '⇄', 'Hypothesis removed': '✕',
  'Root cause confirmed': '✓', 'Resolution recorded': '⚑', 'Investigation closed': '■',
};

export default function TimelineItem({ activity, last, showInvestigation }) {
  return (
    <li className="relative flex gap-3 pb-5">
      {!last && <span className="absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-px bg-white/10" />}
      <span className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-light text-sm text-brand-violet ring-1 ring-white/10">
        {ICONS[activity.action] || '•'}
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-white">{activity.action}</p>
        <p className="break-words text-sm text-slate-300">{activity.description}</p>
        <p className="mt-0.5 text-xs text-slate-500">
          {activity.performedBy?.name || 'Unknown'} · {formatDateTime(activity.createdAt)}
          {showInvestigation && activity.investigationId?.title && <> · <span className="text-slate-400">{activity.investigationId.title}</span></>}
        </p>
      </div>
    </li>
  );
}
