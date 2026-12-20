import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Badge from '../components/Badge';
import StatusStepper from '../components/StatusStepper';
import TimelineItem from '../components/TimelineItem';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmDialog from '../components/ConfirmDialog';
import EvidenceSection from '../components/investigation/EvidenceSection';
import HypothesisSection from '../components/investigation/HypothesisSection';
import ResolutionSection from '../components/investigation/ResolutionSection';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import * as svc from '../services/investigationService';
import { NEXT_STATUS } from '../utils/constants';
import { canManage, formatDateTime, getErrorMessage, idOf, isOwnerOrAdmin } from '../utils/format';

const Info = ({ label, children }) => (
  <div>
    <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
    <div className="mt-0.5 text-sm text-slate-200">{children || '—'}</div>
  </div>
);

export default function InvestigationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [state, setState] = useState({ inv: null, evidence: [], hypotheses: [], timeline: [], resolution: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [advancing, setAdvancing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // One reload() refreshes everything, so the page always mirrors the database.
  const load = useCallback(async () => {
    try {
      const [inv, evidence, hypotheses, timeline, resolution] = await Promise.all([
        svc.getInvestigation(id), svc.listEvidence(id), svc.listHypotheses(id), svc.getTimeline(id), svc.getResolution(id),
      ]);
      setState({ inv, evidence, hypotheses, timeline, resolution });
      setError('');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { setLoading(true); load(); }, [load]);

  if (loading) return <LoadingSpinner />;
  if (error && !state.inv) {
    return (
      <div className="space-y-3">
        <ErrorMessage message={error} onRetry={load} />
        <Link to="/investigations" className="btn-secondary">← Back to investigations</Link>
      </div>
    );
  }

  const { inv, evidence, hypotheses, timeline, resolution } = state;
  const next = NEXT_STATUS[inv.status];
  const manage = canManage(inv, user);
  const rootCause = hypotheses.find((h) => h._id === idOf(inv.confirmedRootCause));

  const advance = async () => {
    setAdvancing(true);
    try {
      await svc.updateInvestigation(inv._id, { status: next });
      toast.success(`Status changed to ${next}`);
      await load();
    } catch (e) {
      toast.error(getErrorMessage(e)); // server explains exactly what is missing
    } finally {
      setAdvancing(false);
    }
  };

  const remove = async () => {
    try {
      await svc.deleteInvestigation(inv._id);
      toast.success('Investigation deleted');
      navigate('/investigations');
    } catch (e) {
      toast.error(getErrorMessage(e));
      setConfirmDelete(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/investigations" className="text-sm text-slate-400 hover:text-white">← All investigations</Link>

      {/* Header */}
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs text-slate-500">{inv.caseId}</p>
            <h1 className="break-words text-2xl font-semibold text-white">{inv.title}</h1>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge value={inv.status} /><Badge value={inv.priority} />
              <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-slate-300 ring-1 ring-inset ring-white/10">Severity: {inv.severity}</span>
              <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-slate-300 ring-1 ring-inset ring-white/10">{inv.environment}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {manage && inv.status !== 'Closed' && <Link to={`/investigations/${inv._id}/edit`} className="btn-secondary">Edit</Link>}
            {isOwnerOrAdmin(inv.createdBy, user) && <button className="btn-secondary text-red-300" onClick={() => setConfirmDelete(true)}>Delete</button>}
            {manage && next && <button className="btn-primary" onClick={advance} disabled={advancing}>{advancing ? 'Updating…' : `Move to ${next} →`}</button>}
          </div>
        </div>
        <StatusStepper status={inv.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Overview */}
          <section className="card space-y-4 p-5">
            <h2 className="font-medium text-white">Overview</h2>
            <p className="whitespace-pre-wrap text-sm text-slate-300">{inv.description}</p>
            <div className="grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
              <Info label="Category">{inv.category}</Info>
              <Info label="Affected service">{inv.affectedService}</Info>
              <Info label="Symptoms"><span className="whitespace-pre-wrap">{inv.symptoms}</span></Info>
              <span />
              <Info label="Expected behaviour"><span className="whitespace-pre-wrap">{inv.expectedBehaviour}</span></Info>
              <Info label="Actual behaviour"><span className="whitespace-pre-wrap">{inv.actualBehaviour}</span></Info>
            </div>
          </section>

          {/* Confirmed root cause */}
          <section className="card p-5">
            <h2 className="mb-3 font-medium text-white">Confirmed root cause</h2>
            {rootCause ? (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
                <p className="font-medium text-emerald-300">✓ {rootCause.title}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">{rootCause.explanation}</p>
              </div>
            ) : (
              <EmptyState title="Not identified yet" message="Confirm exactly one hypothesis below to mark it as the root cause." />
            )}
          </section>

          <EvidenceSection investigation={inv} evidence={evidence} onChanged={load} />
          <HypothesisSection investigation={inv} hypotheses={hypotheses} evidence={evidence} onChanged={load} />
          <ResolutionSection investigation={inv} resolution={resolution} rootCauseHypothesis={rootCause} onChanged={load} />
        </div>

        {/* Sidebar column */}
        <div className="space-y-6">
          <section className="card space-y-4 p-5">
            <h2 className="font-medium text-white">Details</h2>
            <Info label="Created by">{inv.createdBy?.name}</Info>
            <Info label="Assigned investigator">{inv.assignedTo?.name || 'Unassigned'}</Info>
            <Info label="Created">{formatDateTime(inv.createdAt)}</Info>
            <Info label="Last updated">{formatDateTime(inv.updatedAt)}</Info>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 font-medium text-white">Activity timeline</h2>
            {timeline.length === 0 ? <EmptyState title="No activity" /> : (
              <ul>{timeline.map((a, i) => <TimelineItem key={a._id} activity={a} last={i === timeline.length - 1} />)}</ul>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog open={confirmDelete} onCancel={() => setConfirmDelete(false)} onConfirm={remove}
        title="Delete investigation?" message="This permanently deletes the investigation, its evidence, hypotheses, resolution and history." />
    </div>
  );
}
