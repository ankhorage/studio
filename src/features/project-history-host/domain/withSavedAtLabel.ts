import { formatTimestamp } from '@/utils/formatTimestamp';

/*** Add the readable save time to one immutable revision without changing its persisted fields. */
export function withSavedAtLabel<TRevision extends { readonly savedAt: string }>(
  revision: TRevision,
) {
  return { ...revision, savedAtLabel: formatTimestamp(revision.savedAt) };
}
