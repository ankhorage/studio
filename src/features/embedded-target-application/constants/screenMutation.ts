/** Studio's host capabilities through which screen-detail projections request manifest screen mutations. */
export const SCREEN_MUTATION_CAPABILITIES = {
  screenMetadata: 'templates.manifest.screen.metadata.update',
  screenRequirements: 'templates.manifest.screen.requirements.update',
} as const;

/** Studio's host capability that creates one blank screen through Templates' safe creation operation. */
export const SCREEN_CREATION_CAPABILITY = 'templates.manifest.screen.create';
