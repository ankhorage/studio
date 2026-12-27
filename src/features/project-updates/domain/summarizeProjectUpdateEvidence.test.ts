import { expect, test } from 'bun:test';

import { summarizeProjectUpdateEvidence } from './summarizeProjectUpdateEvidence';

test('summarizes nothing before APM returns a result', () => {
  expect(summarizeProjectUpdateEvidence({})).toEqual({});
});

test('lists returned inventory without inventing versions or counts', () => {
  const { status } = summarizeProjectUpdateEvidence({
    status: {
      currency: 'unknown',
      dependencies: [
        { direct: true, name: 'direct-a', lockedVersion: '1.0.0', availability: {} },
        { direct: false, name: 'transitive-b', findings: [] },
      ],
    },
  });

  expect(status).toEqual({
    facts: ['Currency: unknown', 'Returned dependencies: 2', 'direct-a · locked: 1.0.0'],
    problems: [],
  });
});

test('keeps blockers, failed checks and host diagnostics as returned', () => {
  const summary = summarizeProjectUpdateEvidence({
    execution: { diagnostics: ['Host unavailable.'] },
    plan: { complete: false, blockers: [{ code: 'plan.peer-conflict', reason: 'Peers clash.' }] },
    verification: { verified: false, checks: [{ id: 'operation', status: 'failed' }] },
  });

  expect(summary.execution).toEqual({ facts: [], problems: ['Host unavailable.'] });
  expect(summary.plan).toEqual({
    facts: ['Plan complete: no'],
    problems: ['plan.peer-conflict: Peers clash.'],
  });
  expect(summary.verification?.facts).toEqual(['Verified: no', 'operation: failed']);
});
