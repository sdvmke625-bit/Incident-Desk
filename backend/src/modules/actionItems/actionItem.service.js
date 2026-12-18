import { ActionItem } from '../../models/ActionItem.js';
import { Incident } from '../../models/Incident.js';
import { AuditLog } from '../../models/AuditLog.js';
import { User } from '../../models/User.js';
import { requireIncidentAccess } from '../incidents/incident.service.js';
import { AppError, notFound, conflict } from '../../utils/errors.js';
export async function listActionItems(user, incidentId) {
  const incident = await Incident.findById(incidentId);
  await requireIncidentAccess(user, incident);
  return ActionItem.find({ incidentId })
    .populate('owner', 'name email')
    .sort({ dueDate: 1, createdAt: -1 });
}
export async function createActionItem(user, incidentId, input) {
  const incident = await Incident.findById(incidentId);
  await requireIncidentAccess(user, incident);
  const ownerId = input.owner || user._id;
  if (user.role !== 'admin' && ownerId.toString() !== user._id.toString())
    throw new AppError('Responders may assign action items only to themselves', 403, 'FORBIDDEN');
  if (!(await User.exists({ _id: ownerId, isActive: true })))
    throw new AppError('Action item owner was not found', 400, 'INVALID_OWNER');
  const item = await ActionItem.create({ ...input, owner: ownerId, incidentId });
  await AuditLog.create({
    entityType: 'ACTION_ITEM',
    entityId: item._id,
    action: 'ACTION_ITEM_CREATED',
    actor: user._id,
    changes: { after: { title: item.title, owner: item.owner, status: item.status } },
  });
  return item.populate('owner', 'name email');
}
export async function updateActionItem(user, id, input) {
  const item = await ActionItem.findById(id);
  if (!item) throw notFound('Action item not found');
  const incident = await Incident.findById(item.incidentId);
  await requireIncidentAccess(user, incident);
  if (user.role !== 'admin' && item.owner.toString() !== user._id.toString())
    throw new AppError(
      'Only the assigned owner or an admin can update this action item',
      403,
      'FORBIDDEN',
    );
  if (incident.status === 'CLOSED' && input.status && input.status !== item.status)
    throw conflict(
      'Action item status cannot be changed after incident closure',
      'INCIDENT_CLOSED',
    );
  if (input.owner && user.role !== 'admin')
    throw new AppError('Only admins can reassign action items', 403, 'FORBIDDEN');
  if (input.owner && !(await User.exists({ _id: input.owner, isActive: true })))
    throw new AppError('Action item owner was not found', 400, 'INVALID_OWNER');
  const before = { status: item.status, owner: item.owner, priority: item.priority };
  Object.assign(item, input);
  if (input.status === 'DONE' && before.status !== 'DONE') item.completedAt = new Date();
  if (input.status && input.status !== 'DONE') item.completedAt = undefined;
  await item.save();
  await AuditLog.create({
    entityType: 'ACTION_ITEM',
    entityId: item._id,
    action: 'ACTION_ITEM_UPDATED',
    actor: user._id,
    changes: { before, after: { status: item.status, owner: item.owner, priority: item.priority } },
  });
  return item.populate('owner', 'name email');
}
