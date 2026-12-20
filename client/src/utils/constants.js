// Mirrors server/utils/constants.js
export const CATEGORIES = ['Application Crash', 'API Failure', 'Database Error', 'Performance', 'Security', 'Network', 'Other'];
export const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const ENVIRONMENTS = ['Development', 'Staging', 'Production'];
export const STATUSES = ['Draft', 'Investigating', 'Root Cause Identified', 'Resolved', 'Closed'];
export const EVIDENCE_TYPES = ['Log', 'Screenshot URL', 'Observation', 'API Response', 'Error Message'];
export const HYPOTHESIS_STATUSES = ['Proposed', 'Under Investigation', 'Confirmed', 'Rejected'];
export const VERIFICATION_OUTCOMES = ['Passed', 'Partial', 'Failed'];

// Next allowed status in the lifecycle (null = final).
export const NEXT_STATUS = {
  Draft: 'Investigating',
  Investigating: 'Root Cause Identified',
  'Root Cause Identified': 'Resolved',
  Resolved: 'Closed',
  Closed: null,
};

export const CHART_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
