import api from './api';

const d = (r) => r.data.data;

export const listInvestigations = (params) => api.get('/investigations', { params }).then((r) => ({ items: r.data.data, pagination: r.data.pagination }));
export const getInvestigation = (id) => api.get(`/investigations/${id}`).then(d);
export const createInvestigation = (body) => api.post('/investigations', body).then(d);
export const updateInvestigation = (id, body) => api.put(`/investigations/${id}`, body).then(d);
export const deleteInvestigation = (id) => api.delete(`/investigations/${id}`);

export const listEvidence = (id) => api.get(`/investigations/${id}/evidence`).then(d);
export const addEvidence = (id, body) => api.post(`/investigations/${id}/evidence`, body).then(d);
export const updateEvidence = (id, body) => api.put(`/evidence/${id}`, body).then(d);
export const deleteEvidence = (id) => api.delete(`/evidence/${id}`);

export const listHypotheses = (id) => api.get(`/investigations/${id}/hypotheses`).then(d);
export const addHypothesis = (id, body) => api.post(`/investigations/${id}/hypotheses`, body).then(d);
export const updateHypothesis = (id, body) => api.put(`/hypotheses/${id}`, body).then(d);
export const deleteHypothesis = (id) => api.delete(`/hypotheses/${id}`);

export const getTimeline = (id) => api.get(`/investigations/${id}/timeline`).then(d);
export const getResolution = (id) => api.get(`/investigations/${id}/resolution`).then(d);
export const saveResolution = (id, body) => api.post(`/investigations/${id}/resolution`, body).then(d);

export const getDashboardStats = () => api.get('/dashboard/stats').then(d);
export const getAnalytics = () => api.get('/analytics').then(d);
