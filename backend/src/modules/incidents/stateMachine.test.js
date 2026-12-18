import { describe, expect, test } from '@jest/globals';
import { evaluateTransition } from './stateMachine.js';

describe('incident transition rules', () => {
  test('allows the first transition into investigation', () => {
    expect(evaluateTransition({ status: 'OPEN' }, 'INVESTIGATING').allowed).toBe(true);
  });
  test('rejects a skipped transition', () => {
    const result = evaluateTransition({ status: 'OPEN' }, 'RESOLVED');
    expect(result.allowed).toBe(false);
    expect(result.reason).toMatch(/Cannot move/);
  });
  test('requires a root cause before identification', () => {
    expect(
      evaluateTransition({ status: 'INVESTIGATING', rootCause: {} }, 'IDENTIFIED').allowed,
    ).toBe(false);
    expect(
      evaluateTransition(
        { status: 'INVESTIGATING', rootCause: { summary: 'Bad deploy' } },
        'IDENTIFIED',
      ).allowed,
    ).toBe(true);
  });
  test('requires notes for mitigation, resolution, and reopening', () => {
    expect(evaluateTransition({ status: 'INVESTIGATING' }, 'MITIGATED').allowed).toBe(false);
    expect(evaluateTransition({ status: 'MITIGATED' }, 'RESOLVED').allowed).toBe(false);
    expect(
      evaluateTransition({ status: 'RESOLVED', rootCause: { summary: 'Cause' } }, 'INVESTIGATING')
        .allowed,
    ).toBe(false);
    expect(
      evaluateTransition(
        { status: 'RESOLVED', rootCause: { summary: 'Cause' } },
        'INVESTIGATING',
        'New regression',
      ).allowed,
    ).toBe(true);
  });
  test('closed incidents are terminal', () => {
    expect(evaluateTransition({ status: 'CLOSED' }, 'INVESTIGATING').allowed).toBe(false);
  });
});
