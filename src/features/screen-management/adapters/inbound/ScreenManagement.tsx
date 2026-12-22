import { Button } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { Carousel } from '@ankhorage/zora/carousel';
import { ContentRail } from '@ankhorage/zora/content-rail';
import { Heading, Text } from '@ankhorage/zora/text';
import { View } from '@ankhorage/zora/view';
import { useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { EmbeddedTargetScope } from '@/types/embeddedTargetApplication';

import {
  createScreenManagementModel,
  type ScreenManagementCard,
} from '../../domain/createScreenManagementModel';

/*** Present the active draft's unordered screen registry through supported card, rail, and swipeable, arrow-controlled carousel surfaces. */
export function ScreenManagement({
  scope,
  onSelectScreen,
}: {
  readonly scope: EmbeddedTargetScope;
  readonly onSelectScreen: (screenId: string) => void;
}) {
  const { cards } = createScreenManagementModel(scope.manifest.screens);
  const [mutationMessage, setMutationMessage] = useState<string>();
  const removeScreen = async (screenId: string) => {
    if (
      scope.authoringExecutor === undefined ||
      scope.projectId === undefined ||
      scope.revisionId === undefined
    )
      return;
    const result = await scope.authoringExecutor({
      capability: 'templates.manifest.screen.remove',
      input: { projectId: scope.projectId, revisionId: scope.revisionId, screenId },
    });
    setMutationMessage(
      result.ok
        ? `Requested removal of ${screenId}.`
        : result.diagnostics.map(({ message }) => message).join(' '),
    );
  };

  return (
    <View gap="l" p="md">
      <View gap="xs">
        <Heading level={1} size="h1">
          Screens
        </Heading>
        <Text>
          The active draft exposes an unordered screen registry. The cards are sorted by canonical
          screen ID for presentation only.
        </Text>
      </View>
      <View when={{ base: false, md: true }}>
        <ContentRail
          accessibilityLabel="Screen cards"
          itemSize="wide"
          nextLabel="Show next screen card"
          previousLabel="Show previous screen card"
          showControls
        >
          {cards.map((card) => (
            <ScreenCard
              card={card}
              key={card.id}
              onRemove={scope.authoringExecutor === undefined ? undefined : removeScreen}
              onSelect={onSelectScreen}
            />
          ))}
        </ContentRail>
      </View>
      <View gap="s" when={{ base: true, md: false }}>
        <Heading level={2} size="h2">
          Screen browser
        </Heading>
        <Text>Swipe or use the arrows to browse screens.</Text>
        <View height={320} width="100%">
          {/* Native Carousel swipe recognition requires a gesture root, which the app shell does not provide. */}
          <GestureHandlerRootView>
            <Carousel
              autoPlay={false}
              loop={false}
              nextLabel="Show next screen"
              previousLabel="Show previous screen"
              showArrows
              showIndicators
              transition="none"
            >
              {cards.map((card) => (
                <ScreenCard
                  card={card}
                  key={card.id}
                  onRemove={scope.authoringExecutor === undefined ? undefined : removeScreen}
                  onSelect={onSelectScreen}
                />
              ))}
            </Carousel>
          </GestureHandlerRootView>
        </View>
      </View>
      <Text emphasis="muted" variant="caption">
        Reordering and drag are unavailable because ScreenRegistry does not publish ordered owner
        semantics. Screen creation requires an owner-supplied screen specification.
      </Text>
      {mutationMessage === undefined ? null : <Text>{mutationMessage}</Text>}
    </View>
  );
}

/*** Render one canonical screen identity as a selectable card with the sole currently constructible screen mutation. */
function ScreenCard({
  card,
  onRemove,
  onSelect,
}: {
  readonly card: ScreenManagementCard;
  readonly onRemove?: (screenId: string) => Promise<void>;
  readonly onSelect: (screenId: string) => void;
}) {
  return (
    <Card
      actions={
        <View direction="row" gap="xs">
          <Button onPress={() => onSelect(card.id)} size="s" variant="outline">
            Edit screen
          </Button>
          {onRemove === undefined ? null : (
            <Button onPress={() => void onRemove(card.id)} size="s" variant="outline">
              Remove
            </Button>
          )}
        </View>
      }
      description={card.description ?? `Canonical screen ID: ${card.id}`}
      title={card.title ?? card.name}
      tone="outline"
    >
      <Text variant="caption">{card.id}</Text>
    </Card>
  );
}
