import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { deleteInvestigation, listInvestigations } from '../services/investigationService';
import { PRIORITIES, STATUSES } from '../utils/constants';
import { canManage, formatDate, getErrorMessage, isOwnerOrAdmin } from '../utils/format';

export default function InvestigationList() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', sort: 'createdAt:desc', page: 1 });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [result, setResult] = useState({ items: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Wait 350 ms after typing before querying the API.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search), 350);
    return () => clearTimeout(t);
  }, [filters.search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page: filters.page, limit: 8, sort: filters.sort };
      if (debouncedSearch) params.search = debouncedSearch;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      setResult(await listInvestigations(params));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [filters.page, filters.sort, filters.status, filters.priority, debouncedSearch]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (name, value) => setFilters((f) => ({ ...f, [name]: value, page: 1 }));
  const onSort = (key) => setFilters((f) => {
    const [field, dir] = f.sort.split(':');
    return { ...f, page: 1, sort: `${key}:${field === key && dir === 'asc' ? 'desc' : 'asc'}` };
  });

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteInvestigation(toDelete._id);
      toast.success('Investigation deleted');
      setToDelete(null);
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'caseId', header: 'ID', render: (r) => <span className="font-mono text-xs text-slate-400">{r.caseId}</span> },
    { key: 'title', header: 'Title', sortKey: 'title', render: (r) => <span className="font-medium text-white">{r.title}</span> },
    { key: 'category', header: 'Category', sortKey: 'category' },
    { key: 'priority', header: 'Priority', sortKey: 'priority', render: (r) => <Badge value={r.priority} /> },
    { key: 'status', header: 'Status', sortKey: 'status', render: (r) => <Badge value={r.status} /> },
    { key: 'assignedTo', header: 'Investigator', render: (r) => r.assignedTo?.name || <span className="text-slate-500">Unassigned</span> },
    { key: 'createdAt', header: 'Created', sortKey: 'createdAt', render: (r) => formatDate(r.createdAt) },
    { key: 'updatedAt', header: 'Updated', sortKey: 'updatedAt', render: (r) => formatDate(r.updatedAt) },
    {
      key: 'actions', header: 'Actions',
      render: (r) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <Link to={`/investigations/${r._id}`} className="btn-ghost">View</Link>
          {canManage(r, user) && r.status !== 'Closed' && <Link to={`/investigations/${r._id}/edit`} className="btn-ghost">Edit</Link>}
          {isOwnerOrAdmin(r.createdBy, user) && <button className="btn-ghost text-red-300" onClick={() => setToDelete(r)}>Delete</button>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Investigations</h1>
          <p className="text-sm text-slate-400">Search, filter and manage every case</p>
        </div>
        <Link to="/investigations/new" className="btn-primary">+ Create investigation</Link>
      </div>

      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input className="input" placeholder="Search title, description, service…" value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))} aria-label="Search" />
        <select className="input" value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)} aria-label="Filter by priority">
          <option value="">All priorities</option>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <button className="btn-secondary" onClick={() => setFilters({ search: '', status: '', priority: '', sort: 'createdAt:desc', page: 1 })}>Reset filters</button>
      </div>

      <ErrorMessage message={error} onRetry={load} />

      <div className="card overflow-hidden">
        {loading && result.items.length === 0 ? <LoadingSpinner /> : result.items.length === 0 && !error ? (
          <EmptyState title="No investigations found" message="Try changing the filters, or create your first investigation."
            action={<Link to="/investigations/new" className="btn-primary">Create investigation</Link>} />
        ) : (
          <div className={loading ? 'opacity-60 transition' : 'transition'}>
            <DataTable columns={columns} rows={result.items} sort={filters.sort} onSort={onSort} onRowClick={(r) => navigate(`/investigations/${r._id}`)} />
            <Pagination pagination={result.pagination} onPage={(p) => setFilters((f) => ({ ...f, page: p }))} />
          </div>
        )}
      </div>

      <ConfirmDialog open={!!toDelete} loading={deleting} onCancel={() => setToDelete(null)} onConfirm={confirmDelete}
        title="Delete investigation?" message={`"${toDelete?.title}" and all of its evidence, hypotheses and history will be permanently deleted.`} />
    </div>
  );
}
