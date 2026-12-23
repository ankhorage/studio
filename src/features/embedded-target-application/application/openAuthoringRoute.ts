import type {
  EmbeddedTargetAuthoringNavigationItem,
  EmbeddedTargetNavigationContainer,
} from '@/types/embeddedTargetApplication';

/*** Open one authoring route under its registered name, once the embedded Navigator is mounted. */
export function openAuthoringRoute(
  navigation: EmbeddedTargetNavigationContainer,
  { params, routeName }: EmbeddedTargetAuthoringNavigationItem,
): void {
  if (!navigation.isReady()) return;
  navigation.navigate(routeName, params);
}
