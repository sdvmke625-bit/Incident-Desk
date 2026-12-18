import { User } from './models/User.js';
import { Incident } from './models/Incident.js';
import { AuditLog } from './models/AuditLog.js';
import { ActionItem } from './models/ActionItem.js';
import { register, login } from './modules/auth/auth.service.js';
import {
  listIncidents,
  createIncident,
  getIncident,
  updateIncident,
  transitionIncident,
  saveRootCause,
} from './modules/incidents/incident.service.js';
import { listTimeline, addNote } from './modules/timeline/timeline.service.js';
import {
  listActionItems,
  createActionItem,
  updateActionItem,
} from './modules/actionItems/actionItem.service.js';
import { buildPostmortem } from './modules/postmortem/postmortem.service.js';
import { summary } from './modules/analytics/analytics.service.js';
import { notFound } from './utils/errors.js';

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
export const controllers = {
  health: (req, res) => ok(res, { status: 'ok' }),
  register: async (req, res) => ok(res, await register(req.body), 201),
  login: async (req, res) => ok(res, await login(req.body)),
  me: (req, res) =>
    ok(res, {
      user: { id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role },
    }),
  users: async (req, res) =>
    ok(res, await User.find({ isActive: true }).select('name email role').sort({ name: 1 })),
  incidents: async (req, res) => ok(res, await listIncidents(req.user, req.query)),
  createIncident: async (req, res) => ok(res, await createIncident(req.user, req.body), 201),
  incident: async (req, res) => ok(res, await getIncident(req.user, req.params.id)),
  updateIncident: async (req, res) =>
    ok(res, await updateIncident(req.user, req.params.id, req.body)),
  transition: async (req, res) =>
    ok(res, await transitionIncident(req.user, req.params.id, req.body.status, req.body.note)),
  rootCause: async (req, res) => ok(res, await saveRootCause(req.user, req.params.id, req.body)),
  timeline: async (req, res) => ok(res, await listTimeline(req.user, req.params.id)),
  addTimeline: async (req, res) =>
    ok(res, await addNote(req.user, req.params.id, req.body.message), 201),
  actionItems: async (req, res) => ok(res, await listActionItems(req.user, req.params.id)),
  createActionItem: async (req, res) =>
    ok(res, await createActionItem(req.user, req.params.id, req.body), 201),
  updateActionItem: async (req, res) =>
    ok(res, await updateActionItem(req.user, req.params.actionItemId, req.body)),
  postmortem: async (req, res) => ok(res, await buildPostmortem(req.user, req.params.id)),
  analytics: async (req, res) => ok(res, await summary(req.user)),
  trends: async (req, res) => ok(res, (await summary(req.user)).trends),
  audit: async (req, res) => {
    const incident = await Incident.findById(req.params.id);
    if (!incident) throw notFound('Incident not found');
    const actionItems = await ActionItem.find({ incidentId: incident._id }).select('_id');
    const rows = await AuditLog.find({
      $or: [
        { entityType: 'INCIDENT', entityId: incident._id },
        { entityType: 'ACTION_ITEM', entityId: { $in: actionItems.map((item) => item._id) } },
      ],
    })
      .populate('actor', 'name email')
      .sort({ createdAt: -1 });
    return ok(res, rows);
  },
};
