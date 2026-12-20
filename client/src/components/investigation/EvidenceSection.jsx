import { useState } from 'react';
import Badge from '../Badge';
import Modal from '../Modal';
import FormInput from '../FormInput';
import ConfirmDialog from '../ConfirmDialog';
import EmptyState from '../EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { addEvidence, deleteEvidence, updateEvidence } from '../../services/investigationService';
import { EVIDENCE_TYPES } from '../../utils/constants';
import { canManage, formatDateTime, getErrorMessage, getFieldErrors, isOwnerOrAdmin } from '../../utils/format';

const EMPTY = { title: '', type: 'Log', description: '', screenshotUrl: '' };

export default function EvidenceSection({ investigation, evidence, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | 'new' | evidence object
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [expanded, setExpanded] = useState({});
  const closed = investigation.status === 'Closed';

  const openForm = (ev) => {
    setErrors({});
    setForm(ev ? { title: ev.title, type: ev.type, description: ev.description, screenshotUrl: ev.screenshotUrl || '' } : EMPTY);
    setEditing(ev || 'new');
  };
  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (!form.description.trim()) errs.description = 'Description / log content is required';
    if (form.screenshotUrl && !/^https?:\/\/\S+$/i.test(form.screenshotUrl)) errs.screenshotUrl = 'Must be a valid http(s) URL';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      if (editing === 'new') await addEvidence(investigation._id, form);
      else await updateEvidence(editing._id, form);
      toast.success(editing === 'new' ? 'Evidence added' : 'Evidence updated');
      setEditing(null);
      onChanged();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      await deleteEvidence(toDelete._id);
      toast.success('Evidence deleted');
      setToDelete(null);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const canEdit = (ev) => !closed && (isOwnerOrAdmin(ev.addedBy, user) || canManage(investigation, user));

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-medium text-white">Evidence <span className="text-sm text-slate-500">({evidence.length})</span></h2>
        {!closed && <button className="btn-primary" onClick={() => openForm(null)}>+ Add evidence</button>}
      </div>

      {evidence.length === 0 ? (
        <EmptyState title="No evidence yet" message="Add logs, error messages, API responses, observations or screenshot links." />
      ) : (
        <ul className="space-y-3">
          {evidence.map((ev) => {
            const long = ev.description.length > 300;
            const open = expanded[ev._id];
            return (
              <li key={ev._id} className="rounded-lg border border-white/10 bg-navy-900/60 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge value={ev.type} className="!bg-brand/15 !text-blue-300 !ring-brand/30" />
                    <h3 className="font-medium text-white">{ev.title}</h3>
                  </div>
                  {canEdit(ev) && (
                    <div className="flex gap-1">
                      <button className="btn-ghost" onClick={() => openForm(ev)}>Edit</button>
                      <button className="btn-ghost text-red-300" onClick={() => setToDelete(ev)}>Delete</button>
                    </div>
                  )}
                </div>
                <pre className={`mt-2 whitespace-pre-wrap break-words rounded bg-black/30 p-3 font-mono text-xs text-slate-300 ${long && !open ? 'max-h-24 overflow-hidden' : ''}`}>{ev.description}</pre>
                {long && <button className="mt-1 text-xs text-brand hover:underline" onClick={() => setExpanded({ ...expanded, [ev._id]: !open })}>{open ? 'Show less' : 'Show more'}</button>}
                {ev.screenshotUrl && (
                  <a href={ev.screenshotUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block text-sm text-brand hover:underline">
                    Open screenshot ↗
                  </a>
                )}
                <p className="mt-2 text-xs text-slate-500">Added by {ev.addedBy?.name || 'Unknown'} · {formatDateTime(ev.createdAt)}</p>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add evidence' : 'Edit evidence'} wide>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormInput label="Title" name="title" required value={form.title} onChange={onChange} error={errors.title} />
          <FormInput as="select" label="Type" name="type" options={EVIDENCE_TYPES} value={form.type} onChange={onChange} error={errors.type} />
          <FormInput as="textarea" rows={6} label="Description / log content" name="description" required value={form.description} onChange={onChange} error={errors.description} className="font-mono" />
          <FormInput label="Screenshot URL (optional)" name="screenshotUrl" type="url" placeholder="https://…" value={form.screenshotUrl} onChange={onChange} error={errors.screenshotUrl} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!toDelete} loading={saving} onCancel={() => setToDelete(null)} onConfirm={confirmDelete}
        title="Delete evidence?" message={`"${toDelete?.title}" will be removed and unlinked from any hypotheses.`} />
    </section>
  );
}
