import { Incident } from '../../models/Incident.js';
import { ActionItem } from '../../models/ActionItem.js';
import { TimelineEvent } from '../../models/TimelineEvent.js';
export function calculateResolutionDurations(incidents, timeline) {
  const incidentById = new Map(incidents.map((incident) => [incident._id.toString(), incident]));
  const segmentStart = new Map(
    incidents.map((incident) => [incident._id.toString(), new Date(incident.detectedAt).getTime()]),
  );
  const durations = new Map();
  for (const event of timeline) {
    const id = event.incidentId.toString();
    if (!incidentById.has(id)) continue;
    const { from, to } = event.metadata || {};
    const at = new Date(event.createdAt).getTime();
    if (from === 'RESOLVED' && to === 'INVESTIGATING') {
      segmentStart.set(id, at);
      continue;
    }
    if (to === 'RESOLVED') {
      const start = segmentStart.get(id) ?? new Date(incidentById.get(id).detectedAt).getTime();
      durations.set(id, (durations.get(id) || 0) + Math.max(0, at - start));
      segmentStart.delete(id);
    }
  }
  for (const [id, incident] of incidentById) {
    const end = incident.resolvedAt ? new Date(incident.resolvedAt).getTime() : null;
    const start = segmentStart.get(id);
    if (end && start !== undefined && ['RESOLVED', 'CLOSED'].includes(incident.status)) {
      durations.set(id, (durations.get(id) || 0) + Math.max(0, end - start));
    } else if (end && !durations.has(id) && ['RESOLVED', 'CLOSED'].includes(incident.status)) {
      durations.set(id, Math.max(0, end - new Date(incident.detectedAt).getTime()));
    }
  }
  return durations;
}
export async function summary(user) {
  const scope =
    user.role === 'admin' ? {} : { $or: [{ reporter: user._id }, { commander: user._id }] };
  const [incidents, actionItems, timeline] = await Promise.all([
    Incident.find(scope).select('status severity service detectedAt resolvedAt'),
    ActionItem.find({ status: { $ne: 'DONE' } }).select('incidentId dueDate status'),
    TimelineEvent.find({ type: 'STATUS_CHANGE' })
      .select('incidentId metadata createdAt')
      .sort({ createdAt: 1 }),
  ]);
  const ids = new Set(incidents.map((i) => i._id.toString()));
  const bySeverity = Object.fromEntries(
    ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'].map((s) => [
      s,
      incidents.filter((i) => i.severity === s).length,
    ]),
  );
  const byService = {};
  for (const item of incidents) byService[item.service] = (byService[item.service] || 0) + 1;
  const open = incidents.filter((i) => !['RESOLVED', 'CLOSED'].includes(i.status));
  const resolved = incidents.filter((i) => i.status === 'RESOLVED');
  const closed = incidents.filter((i) => i.status === 'CLOSED');
  const durations = calculateResolutionDurations(incidents, timeline);
  const durationValues = [...durations.values()].filter((n) => Number.isFinite(n) && n >= 0);
  const avgMs = durationValues.length
    ? durationValues.reduce((total, value) => total + value, 0) / durationValues.length
    : 0;
  const serviceFilter = new Set(ids);
  return {
    total: incidents.length,
    open: open.length,
    resolved: resolved.length,
    closed: closed.length,
    bySeverity,
    byService,
    averageResolutionHours: Number((avgMs / 3600000).toFixed(1)),
    overdueActionItems: actionItems.filter(
      (a) => serviceFilter.has(a.incidentId.toString()) && a.dueDate && a.dueDate < new Date(),
    ).length,
    trends: await trendRows(scope),
  };
}
async function trendRows(scope) {
  const since = new Date();
  since.setDate(since.getDate() - 27);
  since.setUTCHours(0, 0, 0, 0);
  const rows = await Incident.aggregate([
    { $match: { ...scope, createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
  ]);
  return rows
    .map(({ _id, count }) => ({ date: _id, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
