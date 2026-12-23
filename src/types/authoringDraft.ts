import type { SerializableValue } from '@ankhorage/contracts';
import type { AnkhAuthoringThemeMutationRequest } from '@ankhorage/templates/authoring';

/** Draft values of one node, in the sections the published authoring draft context exposes. */
export type AuthoringDraftValues = Readonly<
  Record<'eventBindings' | 'propBindings' | 'properties', AuthoringDraftSection>
>;

/** Serializable drafts of one section, keyed by property or event name. */
export type AuthoringDraftSection = Readonly<Record<string, SerializableValue>>;

/** Transient input drafts together with the manifest sources they were initialized from. */
export type AuthoringDraft = AuthoringDraftValues & { readonly sources: AuthoringDraftValues };

/** The mutation fields shared by every published control event, without its target identity. */
export type StructureMutationPayload = OmitFromEach<
  AnkhAuthoringThemeMutationRequest,
  'pathPrefix' | 'themeId'
>;

type OmitFromEach<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
