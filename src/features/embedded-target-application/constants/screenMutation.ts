/** Studio's host capabilities through which screen-detail projections request manifest screen mutations. */
export const SCREEN_MUTATION_CAPABILITIES = {
  screenMetadata: 'templates.manifest.screen.metadata.update',
  screenRequirements: 'templates.manifest.screen.requirements.update',
} as const;
