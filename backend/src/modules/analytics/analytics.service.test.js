import { describe, expect, test } from '@jest/globals';
import { calculateResolutionDurations } from './analytics.service.js';

const date = (hours) => new Date(hours * 60 * 60 * 1000);
const incidentId = '64a000000000000000000001';
const makeEvent = (from, to, hours) => ({
  incidentId,
  metadata: { from, to },
  createdAt: date(hours),
});

describe('resolution duration calculation', () => {
  test('measures from detection through the first resolution', () => {
    const incidents = [
      { _id: incidentId, detectedAt: date(0), resolvedAt: date(2), status: 'RESOLVED' },
    ];
    const result = calculateResolutionDurations(incidents, [makeEvent('MITIGATED', 'RESOLVED', 2)]);
    expect(result.get(incidentId)).toBe(2 * 60 * 60 * 1000);
  });
  test('adds only detection and reopened investigation periods, excluding resolved downtime', () => {
    const incidents = [
      { _id: incidentId, detectedAt: date(0), resolvedAt: date(5), status: 'CLOSED' },
    ];
    const events = [
      makeEvent('MITIGATED', 'RESOLVED', 2),
      makeEvent('RESOLVED', 'INVESTIGATING', 4),
      makeEvent('MITIGATED', 'RESOLVED', 5),
      makeEvent('RESOLVED', 'CLOSED', 5),
    ];
    const result = calculateResolutionDurations(incidents, events);
    expect(result.get(incidentId)).toBe(3 * 60 * 60 * 1000);
  });
  test('uses stored timestamps when a legacy incident has no resolution transition event', () => {
    const incidents = [
      { _id: incidentId, detectedAt: date(1), resolvedAt: date(3), status: 'CLOSED' },
    ];
    expect(calculateResolutionDurations(incidents, []).get(incidentId)).toBe(2 * 60 * 60 * 1000);
  });
});
