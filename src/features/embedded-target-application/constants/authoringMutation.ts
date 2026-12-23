/** Studio's Edit-only host capability that applies one control mutation to a transient input draft. */
export const DRAFT_MUTATION_CAPABILITY = 'studio.authoring.draft.update';

/** Published Templates operations the Studio host authorizes for the selected node. */
export const NODE_MUTATION_CAPABILITIES = {
  bindingEventAppend: 'templates.manifest.binding.event.append',
  bindingEventMove: 'templates.manifest.binding.event.move',
  bindingEventRemove: 'templates.manifest.binding.event.remove',
  bindingPropRemove: 'templates.manifest.binding.prop.remove',
  bindingPropUpsert: 'templates.manifest.binding.prop.upsert',
  instancePropertyUpdate: 'templates.manifest.instance-property.update',
} as const;
