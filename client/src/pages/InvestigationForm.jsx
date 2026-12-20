import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import FormInput from '../components/FormInput';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { useToast } from '../context/ToastContext';
import { createInvestigation, getInvestigation, updateInvestigation } from '../services/investigationService';
import { getUsers } from '../services/authService';
import { CATEGORIES, ENVIRONMENTS, PRIORITIES, SEVERITIES } from '../utils/constants';
import { getErrorMessage, getFieldErrors, idOf } from '../utils/format';

const EMPTY = {
  title: '', description: '', category: CATEGORIES[0], severity: 'Medium', priority: 'Medium', environment: 'Production',
  affectedService: '', symptoms: '', expectedBehaviour: '', actualBehaviour: '', assignedTo: '',
};
const REQUIRED = ['title', 'description', 'affectedService', 'symptoms', 'expectedBehaviour', 'actualBehaviour'];
const LABELS = {
  title: 'Title', description: 'Description', affectedService: 'Affected service', symptoms: 'Symptoms',
  expectedBehaviour: 'Expected behaviour', actualBehaviour: 'Actual behaviour',
};

// Used for both "create" (/investigations/new) and "edit" (/investigations/:id/edit).
export default function InvestigationForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [users, setUsers] = useState([]);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getUsers().then(setUsers).catch(() => {});
    if (!isEdit) return;
    getInvestigation(id)
      .then((inv) => {
        const next = { ...EMPTY };
        Object.keys(EMPTY).forEach((k) => { next[k] = k === 'assignedTo' ? idOf(inv.assignedTo) || '' : inv[k] ?? ''; });
        setForm(next);
      })
      .catch((e) => setApiError(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: undefined });
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    setApiError('');
    const e = {};
    REQUIRED.forEach((k) => { if (!form[k].trim()) e[k] = `${LABELS[k]} is required`; });
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      const payload = { ...form, assignedTo: form.assignedTo || null };
      const saved = isEdit ? await updateInvestigation(id, payload) : await createInvestigation(payload);
      toast.success(isEdit ? 'Investigation updated' : 'Investigation created');
      navigate(`/investigations/${saved._id}`);
    } catch (err) {
      setErrors(getFieldErrors(err));
      setApiError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const userOptions = [{ value: '', label: 'Unassigned' }, ...users.map((u) => ({ value: u._id, label: `${u.name} (${u.role})` }))];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-white">{isEdit ? 'Edit investigation' : 'New investigation'}</h1>
        <p className="text-sm text-slate-400">{isEdit ? 'Update the incident details.' : 'New investigations start in the Draft status.'}</p>
      </div>
      <form onSubmit={onSubmit} noValidate className="card space-y-4 p-6">
        <ErrorMessage message={apiError} />
        <FormInput label="Investigation title" name="title" required value={form.title} onChange={onChange} error={errors.title} maxLength={150} placeholder="e.g. Checkout API returns 500 after deploy" />
        <FormInput as="textarea" label="Description" name="description" required value={form.description} onChange={onChange} error={errors.description} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput as="select" label="Incident category" name="category" required options={CATEGORIES} value={form.category} onChange={onChange} error={errors.category} />
          <FormInput label="Affected service" name="affectedService" required value={form.affectedService} onChange={onChange} error={errors.affectedService} placeholder="e.g. payments-api" />
          <FormInput as="select" label="Severity" name="severity" required options={SEVERITIES} value={form.severity} onChange={onChange} error={errors.severity} />
          <FormInput as="select" label="Priority" name="priority" required options={PRIORITIES} value={form.priority} onChange={onChange} error={errors.priority} />
          <FormInput as="select" label="Environment" name="environment" required options={ENVIRONMENTS} value={form.environment} onChange={onChange} error={errors.environment} />
          <FormInput as="select" label="Assigned investigator" name="assignedTo" options={userOptions} value={form.assignedTo} onChange={onChange} error={errors.assignedTo} />
        </div>
        <FormInput as="textarea" label="Symptoms" name="symptoms" required value={form.symptoms} onChange={onChange} error={errors.symptoms} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput as="textarea" label="Expected behaviour" name="expectedBehaviour" required value={form.expectedBehaviour} onChange={onChange} error={errors.expectedBehaviour} />
          <FormInput as="textarea" label="Actual behaviour" name="actualBehaviour" required value={form.actualBehaviour} onChange={onChange} error={errors.actualBehaviour} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create investigation'}</button>
        </div>
      </form>
    </div>
  );
}
