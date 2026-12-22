import type { EmbeddedTargetNavigation } from '@/types/embeddedTargetApplication';

/*** Find the outermost navigation object of the isolated target tree. */
export function resolveRootNavigation(
  navigation: EmbeddedTargetNavigation,
): EmbeddedTargetNavigation {
  const parent = navigation.getParent();
  return parent === undefined ? navigation : resolveRootNavigation(parent);
}
