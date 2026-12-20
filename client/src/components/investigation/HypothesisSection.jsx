import { useState } from 'react';
import Badge from '../Badge';
import Modal from '../Modal';
import FormInput from '../FormInput';
import ConfirmDialog from '../ConfirmDialog';
import EmptyState from '../EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { addHypothesis, deleteHypothesis, updateHypothesis } from '../../services/investigationService';
import { canManage, formatDate, getErrorMessage, getFieldErrors, idOf, isOwnerOrAdmin } from '../../utils/format';

const EMPTY = { title: '', explanation: '', linkedEvidence: [] };

export default function HypothesisSection({ investigation, hypotheses, evidence, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const closed = investigation.status === 'Closed';
  const locked = ['Resolved', 'Closed'].includes(investigation.status);

  const openForm = (h) => {
    setErrors({});
    setForm(h ? { title: h.title, explanation: h.explanation, linkedEvidence: h.linkedEvidence.map(idOf) } : EMPTY);
    setEditing(h || 'new');
  };
  const toggleEvidence = (id) => setForm((f) => ({
    ...f, linkedEvidence: f.linkedEvidence.includes(id) ? f.linkedEvidence.filter((x) => x !== id) : [...f.linkedEvidence, id],
  }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (!form.explanation.trim()) errs.explanation = 'Explanation is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      if (editing === 'new') await addHypothesis(investigation._id, form);
      else await updateHypothesis(editing._id, form);
      toast.success(editing === 'new' ? 'Hypothesis created' : 'Hypothesis updated');
      setEditing(null);
      onChanged();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (h, status) => {
    try {
      await updateHypothesis(h._id, { status });
      toast.success(`Hypothesis marked ${status}`);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err)); // e.g. "Another hypothesis is already confirmed…"
    }
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      await deleteHypothesis(toDelete._id);
      toast.success('Hypothesis deleted');
      setToDelete(null);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setToDelete(null);
    } finally {
      setSaving(false);
    }
  };

  const canEdit = (h) => !closed && (isOwnerOrAdmin(h.createdBy, user) || canManage(investigation, user));

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-medium text-white">Hypotheses <span className="text-sm text-slate-500">({hypotheses.length})</span></h2>
        {!closed && <button className="btn-primary" onClick={() => openForm(null)}>+ Add hypothesis</button>}
      </div>

      {hypotheses.length === 0 ? (
        <EmptyState title="No hypotheses yet" message="Propose possible causes, link supporting evidence, then confirm the one that explains the incident." />
      ) : (
        <ul className="space-y-3">
          {hypotheses.map((h) => (
            <li key={h._id} className={`rounded-lg border p-4 ${h.status === 'Confirmed' ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-white/10 bg-navy-900/60'}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-medium text-white">{h.title}</h3>
                  <Badge value={h.status} />
                </div>
                {canEdit(h) && (
                  <div className="flex flex-wrap gap-1">
                    {h.status === 'Proposed' && <button className="btn-ghost" onClick={() => setStatus(h, 'Under Investigation')}>Investigate</button>}
                    {h.status !== 'Confirmed' && h.status !== 'Rejected' && !locked && <button className="btn-ghost text-emerald-300" onClick={() => setStatus(h, 'Confirmed')}>Confirm</button>}
                    {h.status !== 'Rejected' && !(locked && h.status === 'Confirmed') && <button className="btn-ghost text-amber-300" onClick={() => setStatus(h, 'Rejected')}>Reject</button>}
                    {h.status === 'Rejected' && <button className="btn-ghost" onClick={() => setStatus(h, 'Proposed')}>Reopen</button>}
                    <button className="btn-ghost" onClick={() => openForm(h)}>Edit</button>
                    <button className="btn-ghost text-red-300" onClick={() => setToDelete(h)}>Delete</button>
                  </div>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{h.explanation}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500">Supporting evidence:</span>
                {h.linkedEvidence.length === 0 ? <span className="text-slate-600">none linked</span> : h.linkedEvidence.map((e) => (
                  <span key={e._id} className="rounded-full bg-brand/15 px-2 py-0.5 text-blue-300 ring-1 ring-inset ring-brand/30">{e.title}</span>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">Created by {h.createdBy?.name || 'Unknown'} · {formatDate(h.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add hypothesis' : 'Edit hypothesis'} wide>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormInput label="Title" name="title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={errors.title} />
          <FormInput as="textarea" label="Explanation" name="explanation" required value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} error={errors.explanation} />
          <fieldset>
            <legend className="label">Link supporting evidence</legend>
            {evidence.length === 0 ? <p className="text-sm text-slate-500">Add evidence first, then link it here.</p> : (
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-white/10 p-2">
                {evidence.map((ev) => (
                  <label key={ev._id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-white/5">
                    <input type="checkbox" checked={form.linkedEvidence.includes(ev._id)} onChange={() => toggleEvidence(ev._id)} />
                    <span className="text-slate-200">{ev.title}</span><span className="text-xs text-slate-500">· {ev.type}</span>
                  </label>
                ))}
              </div>
            )}
            {errors.linkedEvidence && <p className="mt-1 text-xs text-red-400">{errors.linkedEvidence}</p>}
          </fieldset>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!toDelete} loading={saving} onCancel={() => setToDelete(null)} onConfirm={confirmDelete}
        title="Delete hypothesis?" message={`"${toDelete?.title}" will be permanently removed.`} />
    </section>
  );
}
