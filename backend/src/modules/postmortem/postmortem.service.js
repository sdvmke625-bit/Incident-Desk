import { Incident } from '../../models/Incident.js';
import { TimelineEvent } from '../../models/TimelineEvent.js';
import { ActionItem } from '../../models/ActionItem.js';
import { requireIncidentAccess } from '../incidents/incident.service.js';
export async function buildPostmortem(user, id) {
  const incident = await Incident.findById(id)
    .populate('reporter', 'name')
    .populate('commander', 'name');
  await requireIncidentAccess(user, incident);
  const [timeline, actionItems] = await Promise.all([
    TimelineEvent.find({ incidentId: id }).populate('author', 'name').sort({ createdAt: 1 }),
    ActionItem.find({ incidentId: id }).populate('owner', 'name').sort({ createdAt: 1 }),
  ]);
  const val = (x) => x?.trim() || 'Not documented';
  const lines = [
    `# ${incident.incidentNumber}: ${incident.title}`,
    '',
    `- **Severity:** ${incident.severity}`,
    `- **Status:** ${incident.status}`,
    `- **Service:** ${incident.service}`,
    `- **Detected:** ${incident.detectedAt?.toISOString() || 'Not recorded'}`,
    `- **Acknowledged:** ${incident.acknowledgedAt?.toISOString() || 'Not recorded'}`,
    `- **Resolved:** ${incident.resolvedAt?.toISOString() || 'Not resolved'}`,
    '',
    '## Impact',
    '',
    val(incident.rootCause?.impact),
    '',
    '## Root cause',
    '',
    val(incident.rootCause?.summary),
    '',
    '## Contributing factors',
    '',
    ...(incident.rootCause?.contributingFactors?.length
      ? incident.rootCause.contributingFactors.map((x) => `- ${x}`)
      : ['Not documented']),
    '',
    '## Resolution',
    '',
    val(incident.rootCause?.resolutionNote),
    '',
    '## Lessons learned',
    '',
    val(incident.rootCause?.lessonsLearned),
    '',
    '## Timeline',
    '',
    ...(timeline.length
      ? timeline.map(
          (event) =>
            `- ${event.createdAt.toISOString()} — **${event.type}** ${event.message} (${event.author?.name || 'Unknown'})`,
        )
      : ['- No timeline entries']),
    '',
    '## Action items',
    '',
    ...(actionItems.length
      ? actionItems.map(
          (item) =>
            `- [${item.status === 'DONE' ? 'x' : ' '}] ${item.title} — ${item.owner?.name || 'Unassigned'} (${item.priority}${item.dueDate ? `, due ${item.dueDate.toISOString().slice(0, 10)}` : ''})`,
        )
      : ['- No action items']),
  ];
  return {
    incidentNumber: incident.incidentNumber,
    generatedAt: new Date(),
    markdown: lines.join('\n'),
  };
}
