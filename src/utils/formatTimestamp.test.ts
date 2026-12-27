import { expect, test } from 'bun:test';

import { formatTimestamp } from './formatTimestamp';

test('presents a persisted timestamp in UTC', () => {
  expect(formatTimestamp('2026-01-26T09:37:00.000Z')).toBe('26 Jan 2026, 09:37 UTC');
});

test('keeps an unparseable value as stored', () => {
  expect(formatTimestamp('unknown')).toBe('unknown');
});
