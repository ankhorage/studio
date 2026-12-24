import { Button, ButtonGroup } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { Chip, ChipGroup } from '@ankhorage/zora/chip';
import { ContentRail } from '@ankhorage/zora/content-rail';
import { Grid, Screen } from '@ankhorage/zora/layout';
import { MasterDetail } from '@ankhorage/zora/master-detail';
import { Modal } from '@ankhorage/zora/modal';
import { createZoraComponentRegistry } from '@ankhorage/zora/registry';
import { SearchInput } from '@ankhorage/zora/search-input';
import { Tab, TabList, TabPanel, Tabs } from '@ankhorage/zora/tabs';
import { Heading, Text } from '@ankhorage/zora/text';
import { TextInput } from '@ankhorage/zora/text-input';
import { View } from '@ankhorage/zora/view';

import { EmbeddedTargetApplication as GeneratedApplicationComponent0 } from '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetApplication';
import { PackageUpdater as GeneratedApplicationComponent1 } from '@/features/project-updates/adapters/inbound/PackageUpdater';
import { StudioProjectContext as GeneratedApplicationComponent2 } from '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectContext';

export const runtimeComponentRegistry = createZoraComponentRegistry({
  Button,
  ButtonGroup,
  Card,
  Chip,
  ChipGroup,
  ContentRail,
  Grid,
  Screen,
  MasterDetail,
  Modal,
  SearchInput,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Heading,
  Text,
  TextInput,
  View,
  EmbeddedTargetApplication: GeneratedApplicationComponent0,
  PackageUpdater: GeneratedApplicationComponent1,
  StudioProjectContext: GeneratedApplicationComponent2,
});
