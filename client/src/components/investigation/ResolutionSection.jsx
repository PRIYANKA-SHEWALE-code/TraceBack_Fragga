import { useState } from 'react';
import Badge from '../Badge';
import Modal from '../Modal';
import FormInput from '../FormInput';
import EmptyState from '../EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { saveResolution } from '../../services/investigationService';
import { VERIFICATION_OUTCOMES } from '../../utils/constants';
import { canManage, formatDateTime, getErrorMessage, getFieldErrors } from '../../utils/format';

const Field = ({ label, value }) => (
  <div>
    <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-200">{value || '—'}</p>
  </div>
);

export default function ResolutionSection({ investigation, resolution, rootCauseHypothesis, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const canRecord = canManage(investigation, user) && ['Root Cause Identified', 'Resolved'].includes(investigation.status);

  const openForm = () => {
    setErrors({});
    setForm(resolution ? {
      rootCause: resolution.rootCause, correctiveAction: resolution.correctiveAction,
      resolutionDescription: resolution.resolutionDescription,
      verificationSteps: resolution.verificationSteps || '', verificationOutcome: resolution.verificationOutcome || '',
    } : {
      // Pre-fill the root cause from the confirmed hypothesis to save typing.
      rootCause: rootCauseHypothesis ? `${rootCauseHypothesis.title}: ${rootCauseHypothesis.explanation}` : '',
      correctiveAction: '', resolutionDescription: '', verificationSteps: '', verificationOutcome: '',
    });
    setOpen(true);
  };
  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    ['rootCause', 'correctiveAction', 'resolutionDescription'].forEach((k) => { if (!form[k]?.trim()) errs[k] = 'This field is required'; });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await saveResolution(investigation._id, form);
      toast.success('Resolution saved');
      setOpen(false);
      onChanged();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-medium text-white">Resolution &amp; verification</h2>
        {canRecord && <button className="btn-primary" onClick={openForm}>{resolution ? 'Edit resolution' : 'Record resolution'}</button>}
      </div>

      {!resolution ? (
        <EmptyState title="No resolution recorded"
          message={investigation.confirmedRootCause
            ? 'Move the case to "Root Cause Identified", then record the corrective action and how you verified the fix.'
            : 'Confirm a hypothesis as the root cause first. After that, you can record the resolution here.'} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Root cause" value={resolution.rootCause} />
          <Field label="Corrective action" value={resolution.correctiveAction} />
          <Field label="Resolution description" value={resolution.resolutionDescription} />
          <Field label="Verification steps" value={resolution.verificationSteps} />
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Verification outcome</p>
            <div className="mt-1">{resolution.verificationOutcome ? <Badge value={resolution.verificationOutcome} /> : <span className="text-sm text-slate-500">Not verified yet</span>}</div>
          </div>
          <Field label="Resolved by" value={`${resolution.resolvedBy?.name || 'Unknown'} · ${formatDateTime(resolution.resolvedAt)}`} />
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={resolution ? 'Edit resolution' : 'Record resolution'} wide>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormInput as="textarea" label="Root cause" name="rootCause" required value={form.rootCause || ''} onChange={onChange} error={errors.rootCause} />
          <FormInput as="textarea" label="Corrective action" name="correctiveAction" required value={form.correctiveAction || ''} onChange={onChange} error={errors.correctiveAction} />
          <FormInput as="textarea" label="Resolution description" name="resolutionDescription" required value={form.resolutionDescription || ''} onChange={onChange} error={errors.resolutionDescription} />
          <FormInput as="textarea" label="Verification steps" name="verificationSteps" value={form.verificationSteps || ''} onChange={onChange} error={errors.verificationSteps} placeholder="How was the fix tested? (required before closing)" />
          <FormInput as="select" label="Verification outcome" name="verificationOutcome" value={form.verificationOutcome || ''} onChange={onChange} error={errors.verificationOutcome}
            options={[{ value: '', label: 'Not verified yet' }, ...VERIFICATION_OUTCOMES]} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save resolution'}</button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
