export const STATUSES = ['OPEN', 'INVESTIGATING', 'IDENTIFIED', 'MITIGATED', 'RESOLVED', 'CLOSED'];
const transitions = {
  OPEN: ['INVESTIGATING'],
  INVESTIGATING: ['IDENTIFIED', 'MITIGATED'],
  IDENTIFIED: ['INVESTIGATING', 'MITIGATED'],
  MITIGATED: ['INVESTIGATING', 'RESOLVED'],
  RESOLVED: ['CLOSED', 'INVESTIGATING'],
  CLOSED: [],
};
export function evaluateTransition(incident, nextStatus, note = '') {
  if (!transitions[incident.status]?.includes(nextStatus))
    return {
      allowed: false,
      reason: `Cannot move an incident from ${incident.status} to ${nextStatus}.`,
    };
  const rootCause = incident.rootCause?.summary?.trim();
  if (nextStatus === 'IDENTIFIED' && !rootCause)
    return { allowed: false, reason: 'Add a root cause summary before identifying the incident.' };
  if (nextStatus === 'MITIGATED' && !note.trim())
    return { allowed: false, reason: 'A mitigation note is required.' };
  if (nextStatus === 'RESOLVED' && !note.trim())
    return { allowed: false, reason: 'A resolution note is required.' };
  if (incident.status === 'RESOLVED' && nextStatus === 'INVESTIGATING' && !note.trim())
    return { allowed: false, reason: 'A reopening reason is required.' };
  if (incident.status === 'RESOLVED' && nextStatus === 'CLOSED' && !rootCause)
    return { allowed: false, reason: 'Document the root cause before closing the incident.' };
  return { allowed: true };
}
