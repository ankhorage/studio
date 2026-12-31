/** Studio's Edit-only host capability that applies one control mutation to a transient input draft. */
export const DRAFT_MUTATION_CAPABILITY = 'studio.authoring.draft.update';

/** Studio's Edit-only host capability that applies one control mutation to the URL media draft. */
export const MEDIA_DRAFT_MUTATION_CAPABILITY = 'studio.authoring.media-draft.update';

/** Published Templates Media Pool operations the Studio host authorizes for the project manifest. */
export const MEDIA_MUTATION_CAPABILITIES = {
  mediaRemove: 'templates.manifest.media.remove',
  mediaUrlRegister: 'templates.manifest.media.url.register',
} as const;

/** Published Storage operation that imports device media into the open project, or replaces it. */
export const STORAGE_UPLOAD_CAPABILITY = 'storage.upload';

/** Templates Media Pool device operations, both served by the trusted host's Storage upload. */
export const MEDIA_STORAGE_CAPABILITIES = {
  mediaImport: STORAGE_UPLOAD_CAPABILITY,
  mediaReplace: STORAGE_UPLOAD_CAPABILITY,
} as const;

/** Studio API operation through which the host reaches the trusted Storage upload. */
export const STORAGE_UPLOAD_OPERATION = 'api.studio-workspace.storage.upload';

/** Published Templates operations the Studio host authorizes for the selected node. */
export const NODE_MUTATION_CAPABILITIES = {
  bindingEventAppend: 'templates.manifest.binding.event.append',
  bindingEventMove: 'templates.manifest.binding.event.move',
  bindingEventRemove: 'templates.manifest.binding.event.remove',
  bindingPropRemove: 'templates.manifest.binding.prop.remove',
  bindingPropUpsert: 'templates.manifest.binding.prop.upsert',
  instancePropertyUpdate: 'templates.manifest.instance-property.update',
} as const;

/** Published Templates operation the Studio host authorizes for a Stack's master-detail relationship. */
export const MASTER_DETAIL_MUTATION_CAPABILITY =
  'templates.manifest.navigator.master-detail.update';

/** Published Templates UI tree operations the Studio host authorizes for the project manifest. */
export const TREE_MUTATION_CAPABILITIES = {
  nodeInsert: 'templates.manifest.node.insert',
  nodeMove: 'templates.manifest.node.move',
  nodeRemove: 'templates.manifest.node.remove',
} as const;

/** Studio's Edit-only host capability that stores the component picker's next search query. */
export const COMPONENT_SEARCH_CAPABILITY = 'studio.authoring.component-search.update';

/** Studio's Edit-only host capabilities that store the layer tree's controlled state. */
export const LAYER_TREE_CAPABILITIES = {
  expansion: 'studio.authoring.layer-tree.expansion.update',
  selection: 'studio.authoring.layer-tree.selection.update',
} as const;
