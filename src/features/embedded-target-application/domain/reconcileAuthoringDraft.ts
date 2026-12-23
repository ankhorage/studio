import type {
  AuthoringDraft,
  AuthoringDraftSection,
  AuthoringDraftValues,
} from '@/types/authoringDraft';

/***
 * Keep each edited draft while its manifest source is unchanged, and take the new source once it
 * changes, so a submitted or inline edit is never overwritten by a stale input value. Returns the
 * stored draft itself when nothing changed.
 */
export function reconcileAuthoringDraft(
  stored: AuthoringDraft | undefined,
  seeds: AuthoringDraftValues,
): AuthoringDraft {
  const next = {
    eventBindings: reconcileSection(
      seeds.eventBindings,
      stored?.eventBindings,
      stored?.sources.eventBindings,
    ),
    propBindings: reconcileSection(
      seeds.propBindings,
      stored?.propBindings,
      stored?.sources.propBindings,
    ),
    properties: reconcileSection(seeds.properties, stored?.properties, stored?.sources.properties),
    sources: seeds,
  };
  return stored !== undefined && JSON.stringify(stored) === JSON.stringify(next) ? stored : next;
}

/*** Choose the edited or the newly sourced value of every draft in one section. */
function reconcileSection(
  seeds: AuthoringDraftSection,
  edited: AuthoringDraftSection | undefined,
  sources: AuthoringDraftSection | undefined,
): AuthoringDraftSection {
  return Object.fromEntries(
    Object.entries(seeds).map(([name, seed]) => {
      const draft = readEntry(edited, name);
      const unchanged = JSON.stringify(readEntry(sources, name)) === JSON.stringify(seed);
      return [name, draft !== undefined && unchanged ? draft : seed];
    }),
  );
}

/*** Read one own record entry without indexing a dynamic field name. */
function readEntry(value: AuthoringDraftSection | undefined, key: string) {
  return Object.entries(value ?? {}).find(([entryKey]) => entryKey === key)?.[1];
}
