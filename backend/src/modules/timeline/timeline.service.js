import { TimelineEvent } from '../../models/TimelineEvent.js';
import { AuditLog } from '../../models/AuditLog.js';
import { Incident } from '../../models/Incident.js';
import { requireIncidentAccess } from '../incidents/incident.service.js';
import { AppError } from '../../utils/errors.js';
export async function listTimeline(user, incidentId) {
  const incident = await Incident.findById(incidentId);
  await requireIncidentAccess(user, incident);
  return TimelineEvent.find({ incidentId }).populate('author', 'name email').sort({ createdAt: 1 });
}
export async function addNote(user, incidentId, message) {
  const incident = await Incident.findById(incidentId);
  await requireIncidentAccess(user, incident);
  if (incident.status === 'CLOSED')
    throw new AppError('Closed incidents cannot receive timeline notes', 409, 'INCIDENT_CLOSED');
  const [event] = await Promise.all([
    TimelineEvent.create({ incidentId, type: 'NOTE', message, author: user._id }),
    AuditLog.create({
      entityType: 'INCIDENT',
      entityId: incidentId,
      action: 'TIMELINE_NOTE_ADDED',
      actor: user._id,
      changes: { after: { message } },
    }),
  ]);
  return event.populate('author', 'name email');
}
