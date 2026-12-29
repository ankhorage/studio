import { Button } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { Chip, ChipGroup } from '@ankhorage/zora/chip';
import { Grid, Screen, ScrollView } from '@ankhorage/zora/layout';
import { Modal } from '@ankhorage/zora/modal';
import { createZoraComponentRegistry } from '@ankhorage/zora/registry';
import { SearchInput } from '@ankhorage/zora/search-input';
import { TabPanel, Tabs } from '@ankhorage/zora/tabs';
import { Heading, Text } from '@ankhorage/zora/text';
import { TextInput } from '@ankhorage/zora/text-input';
import { View } from '@ankhorage/zora/view';

import { EmbeddedTargetApplication as GeneratedApplicationComponent0 } from '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetApplication';
import { StudioAuthoringMode as GeneratedApplicationComponent2 } from '@/features/embedded-target-application/adapters/inbound/StudioAuthoringMode';
import { StudioRevisionReturn as GeneratedApplicationComponent6 } from '@/features/embedded-target-application/adapters/inbound/StudioRevisionReturn';
import { PackageUpdater as GeneratedApplicationComponent1 } from '@/features/project-updates/adapters/inbound/PackageUpdater';
import { StudioProjectContext as GeneratedApplicationComponent3 } from '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectContext';
import { StudioProjectDetailPane as GeneratedApplicationComponent4 } from '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectDetailPane';
import { StudioProjectTools as GeneratedApplicationComponent5 } from '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectTools';

export const runtimeComponentRegistry = createZoraComponentRegistry({
  Button,
  Card,
  Chip,
  ChipGroup,
  Grid,
  Screen,
  ScrollView,
  Modal,
  SearchInput,
  TabPanel,
  Tabs,
  Heading,
  Text,
  TextInput,
  View,
  EmbeddedTargetApplication: GeneratedApplicationComponent0,
  PackageUpdater: GeneratedApplicationComponent1,
  StudioAuthoringMode: GeneratedApplicationComponent2,
  StudioProjectContext: GeneratedApplicationComponent3,
  StudioProjectDetailPane: GeneratedApplicationComponent4,
  StudioProjectTools: GeneratedApplicationComponent5,
  StudioRevisionReturn: GeneratedApplicationComponent6,
});
