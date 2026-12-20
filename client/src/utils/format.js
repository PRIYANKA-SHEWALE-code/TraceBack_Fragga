export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

export const formatDateTime = (d) =>
  d ? new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

// Pulls the server's { message, details } out of an Axios error.
export const getErrorMessage = (err) => {
  const data = err?.response?.data;
  if (data?.details?.length) return data.details.map((d) => d.message).join('. ');
  return data?.message || err?.message || 'Something went wrong';
};

// Server returns details as [{field,message}] – turn into { field: message } for forms.
export const getFieldErrors = (err) => {
  const out = {};
  (err?.response?.data?.details || []).forEach((d) => { if (d.field && !out[d.field]) out[d.field] = d.message; });
  return out;
};

export const idOf = (v) => (v && typeof v === 'object' ? v._id : v);

// Mirrors the server's permission rules so we only show buttons the user can really use.
export const canManage = (inv, user) =>
  !!user && (user.role === 'Admin' || idOf(inv.createdBy) === user._id || idOf(inv.assignedTo) === user._id);
export const isOwnerOrAdmin = (ownerId, user) => !!user && (user.role === 'Admin' || idOf(ownerId) === user._id);
