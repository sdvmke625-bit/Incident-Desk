import { Incident } from '../../models/Incident.js';
import { TimelineEvent } from '../../models/TimelineEvent.js';
import { AuditLog } from '../../models/AuditLog.js';
import { User } from '../../models/User.js';
import { evaluateTransition } from './stateMachine.js';
import { AppError, notFound, conflict } from '../../utils/errors.js';

function referenceId(value) {
  return value?._id ? value._id.toString() : value?.toString();
}
export function canAccessIncident(user, incident) {
  return (
    user.role === 'admin' ||
    referenceId(incident.reporter) === user._id.toString() ||
    referenceId(incident.commander) === user._id.toString()
  );
}
export async function requireIncidentAccess(user, incident) {
  if (!incident) throw notFound('Incident not found');
  if (!canAccessIncident(user, incident))
    throw new AppError('You do not have access to this incident', 403, 'FORBIDDEN');
}
export async function listIncidents(user, query) {
  const page = Math.max(1, Number(query.page) || 1),
    limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const filter =
    user.role === 'admin' ? {} : { $or: [{ reporter: user._id }, { commander: user._id }] };
  if (query.status) filter.status = query.status;
  if (query.severity) filter.severity = query.severity;
  if (query.service) filter.service = new RegExp(escapeRegex(query.service), 'i');
  if (query.search)
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: ['incidentNumber', 'title', 'description', 'service'].map((k) => ({
          [k]: new RegExp(escapeRegex(query.search), 'i'),
        })),
      },
    ];
  const [items, total] = await Promise.all([
    Incident.find(filter)
      .populate('reporter', 'name email')
      .populate('commander', 'name email')
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
export async function createIncident(user, input) {
  if (input.commander && user.role !== 'admin')
    throw new AppError('Only admins can assign an incident commander', 403, 'FORBIDDEN');
  if (input.commander && !(await User.exists({ _id: input.commander, isActive: true })))
    throw new AppError('Commander was not found', 400, 'INVALID_COMMANDER');
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const incident = await Incident.create({
    ...input,
    reporter: user._id,
    incidentNumber: `INC-${date}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
  });
  await Promise.all([
    TimelineEvent.create({
      incidentId: incident._id,
      type: 'SYSTEM',
      message: 'Incident created',
      author: user._id,
      metadata: { status: 'OPEN' },
    }),
    AuditLog.create({
      entityType: 'INCIDENT',
      entityId: incident._id,
      action: 'INCIDENT_CREATED',
      actor: user._id,
      changes: {
        after: { title: incident.title, severity: incident.severity, service: incident.service },
      },
    }),
  ]);
  return incident;
}
export async function getIncident(user, id) {
  const incident = await Incident.findById(id)
    .populate('reporter', 'name email')
    .populate('commander', 'name email');
  await requireIncidentAccess(user, incident);
  return incident;
}
export async function updateIncident(user, id, input) {
  const incident = await Incident.findById(id);
  await requireIncidentAccess(user, incident);
  if (incident.status === 'CLOSED')
    throw conflict('Closed incidents cannot be edited', 'INCIDENT_CLOSED');
  if ('commander' in input && user.role !== 'admin')
    throw new AppError('Only admins can assign an incident commander', 403, 'FORBIDDEN');
  if (input.commander && !(await User.exists({ _id: input.commander, isActive: true })))
    throw new AppError('Commander was not found', 400, 'INVALID_COMMANDER');
  const before = {},
    after = {};
  for (const key of Object.keys(input)) {
    before[key] = incident[key];
    after[key] = input[key];
    incident[key] = input[key];
  }
  await incident.save();
  if (Object.keys(input).length) {
    await AuditLog.create({
      entityType: 'INCIDENT',
      entityId: incident._id,
      action: 'INCIDENT_UPDATED',
      actor: user._id,
      changes: { before, after },
    });
    if (input.severity && before.severity !== after.severity)
      await TimelineEvent.create({
        incidentId: incident._id,
        type: 'SEVERITY_CHANGE',
        message: `Severity changed from ${before.severity} to ${after.severity}`,
        author: user._id,
        metadata: { before: before.severity, after: after.severity },
      });
  }
  return incident;
}
export async function transitionIncident(user, id, nextStatus, note) {
  const incident = await Incident.findById(id);
  await requireIncidentAccess(user, incident);
  const result = evaluateTransition(incident, nextStatus, note);
  if (!result.allowed) throw conflict(result.reason, 'INVALID_TRANSITION');
  const previousStatus = incident.status;
  incident.status = nextStatus;
  if (nextStatus === 'INVESTIGATING' && !incident.acknowledgedAt)
    incident.acknowledgedAt = new Date();
  if (nextStatus === 'RESOLVED') {
    incident.resolvedAt = new Date();
    if (note) incident.rootCause.resolutionNote = note.trim();
  }
  if (previousStatus === 'RESOLVED' && nextStatus === 'INVESTIGATING')
    incident.resolvedAt = undefined;
  await incident.save();
  await Promise.all([
    TimelineEvent.create({
      incidentId: incident._id,
      type: 'STATUS_CHANGE',
      message: note?.trim() || `Status changed from ${previousStatus} to ${nextStatus}`,
      author: user._id,
      metadata: { from: previousStatus, to: nextStatus, note: note?.trim() || '' },
    }),
    AuditLog.create({
      entityType: 'INCIDENT',
      entityId: incident._id,
      action: 'STATUS_CHANGED',
      actor: user._id,
      changes: {
        before: { status: previousStatus },
        after: { status: nextStatus, note: note?.trim() || '' },
      },
    }),
  ]);
  return incident;
}
export async function saveRootCause(user, id, input) {
  const incident = await Incident.findById(id);
  await requireIncidentAccess(user, incident);
  if (incident.status === 'CLOSED')
    throw conflict('Closed incidents cannot be edited', 'INCIDENT_CLOSED');
  const before = incident.rootCause.toObject();
  incident.rootCause = { ...incident.rootCause.toObject(), ...input };
  if (input.impact !== undefined) incident.rootCause.impact = input.impact;
  await incident.save();
  await AuditLog.create({
    entityType: 'INCIDENT',
    entityId: incident._id,
    action: 'ROOT_CAUSE_UPDATED',
    actor: user._id,
    changes: { before, after: incident.rootCause.toObject() },
  });
  return incident;
}
export async function getIncidentSubresource(user, id, Model, sort = { createdAt: 1 }) {
  const incident = await Incident.findById(id);
  await requireIncidentAccess(user, incident);
  return Model.find({ incidentId: incident._id }).sort(sort);
}
