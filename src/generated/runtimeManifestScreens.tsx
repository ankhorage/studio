import type { AppManifest } from '@ankhorage/contracts';
import { Button, ButtonGroup } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { ContentRail } from '@ankhorage/zora/content-rail';
import { Screen } from '@ankhorage/zora/layout';
import { MasterDetail } from '@ankhorage/zora/master-detail';
import { createZoraComponentRegistry } from '@ankhorage/zora/registry';
import { SearchInput } from '@ankhorage/zora/search-input';
import { Heading, Text } from '@ankhorage/zora/text';
import { TextInput } from '@ankhorage/zora/text-input';
import { View } from '@ankhorage/zora/view';

import { EmbeddedTargetApplication as GeneratedApplicationComponent0 } from '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetApplication';
import { StudioProjectContext as GeneratedApplicationComponent1 } from '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectContext';
import { StudioRuntimeScreen } from '@/features/studio-workspace-navigation/adapters/inbound/StudioRuntimeScreen';

import runtimeManifest from '../ankh.manifest';

const manifest: AppManifest = runtimeManifest;
const registry = createZoraComponentRegistry({
  Button,
  ButtonGroup,
  Card,
  ContentRail,
  Screen,
  MasterDetail,
  SearchInput,
  Heading,
  Text,
  TextInput,
  View,
  EmbeddedTargetApplication: GeneratedApplicationComponent0,
  StudioProjectContext: GeneratedApplicationComponent1,
});

function createManifestScreen(screenId: string) {
  const screen = Object.entries(manifest.screens).find(([id]) => id === screenId)?.[1];
  if (screen === undefined) {
    throw new Error(`Generated Runtime screen binding is missing manifest screen '${screenId}'.`);
  }
  return function ManifestScreen() {
    return <StudioRuntimeScreen manifest={manifest} registry={registry} screen={screen} />;
  };
}

export const ManifestScreen0 = createManifestScreen('studio-build');
export const ManifestScreen1 = createManifestScreen('studio-operate');
export const ManifestScreen2 = createManifestScreen('studio-process-engine');
export const ManifestScreen3 = createManifestScreen('studio-project');
export const ManifestScreen4 = createManifestScreen('studio-release');
export const ManifestScreen5 = createManifestScreen('studio-workspace');
