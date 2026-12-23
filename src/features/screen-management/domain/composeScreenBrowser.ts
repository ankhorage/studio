import type { ScreenRegistry, UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import type { createAnkhAuthoringConfiguration } from '@ankhorage/templates/authoring';

import { SCREEN_SELECTION_CAPABILITY } from '../constants/screenSelection';
import {
  createScreenManagementModel,
  type ScreenManagementCard,
} from './createScreenManagementModel';

/** The node Templates publishes for its generic projection of the screen registry. */
const REGISTRY_NODE_ID = 'ankh-screen-registry';

/** Input of the published Templates screen removal, scoped to the loaded project revision. */
interface ScreenRemoval {
  readonly capability: Capability['id'];
  readonly projectId: string;
  readonly revisionId: string;
}

/***
 * Present the registry of Templates' `/ankh/screens` screen as cards in a desktop ContentRail and a
 * mobile Carousel. Only the generic registry projection is replaced, so every owner control beside
 * it is retained. Removal is offered only when the host supplies it, and reordering never is.
 */
export function composeScreenBrowser<
  TConfiguration extends Pick<
    ReturnType<typeof createAnkhAuthoringConfiguration>,
    'dataBindings' | 'screens'
  >,
>(
  configuration: TConfiguration,
  input: {
    readonly screenRegistry: ScreenRegistry;
    readonly removal?: ScreenRemoval;
  },
): TConfiguration {
  const screen = configuration.screens.screens;
  if (screen === undefined) return configuration;
  const { cards } = createScreenManagementModel(input.screenRegistry);
  const desktop = cards.map((card) => createCard('desktop', card, input.removal));
  const mobile = cards.map((card) => createCard('mobile', card, input.removal));
  const feedback = createFeedback();
  const browser: readonly UiNode[] = [
    feedback.node,
    createDesktopRail(desktop.map(({ node }) => node)),
    createMobileCarousel(mobile.map(({ node }) => node)),
    {
      id: 'ankh-screen-browser-note',
      type: 'Text',
      props: {
        text: 'Cards are sorted by canonical screen ID for presentation only. Reordering and drag are unavailable because ScreenRegistry does not publish ordered owner semantics.',
        variant: 'caption',
      },
    },
  ];

  const bindings = [feedback.binding, ...[...desktop, ...mobile].flatMap((card) => card.bindings)];

  return {
    ...configuration,
    dataBindings: {
      ...configuration.dataBindings,
      ...Object.fromEntries(bindings.map((binding) => [binding.componentId, binding])),
    },
    screens: {
      ...configuration.screens,
      screens: {
        ...screen,
        children: (screen.children ?? []).flatMap((child) =>
          child.id === REGISTRY_NODE_ID ? browser : [child],
        ),
      },
    },
  };
}

/*** Show Runtime's own failure message when a selection or removal request is rejected. */
function createFeedback() {
  const id = 'ankh-screen-browser-feedback';
  return {
    binding: {
      componentId: id,
      componentType: 'Text',
      props: {
        text: {
          value: {
            kind: 'fallback' as const,
            value: { capability: 'runtime.eventOperation', path: 'errorMessage' },
            fallback: { kind: 'literal' as const, value: '' },
          },
        },
      },
    },
    node: { id, type: 'Text' },
  };
}

/*** Keep the wide presentation in ContentRail from the `md` breakpoint upwards. */
function createDesktopRail(cards: readonly UiNode[]): UiNode {
  return {
    id: 'ankh-screen-browser-desktop',
    type: 'View',
    props: { when: { base: false, md: true } },
    children: [
      {
        id: 'ankh-screen-rail',
        type: 'ContentRail',
        props: {
          accessibilityLabel: 'Screen cards',
          itemSize: 'wide',
          nextLabel: 'Show next screen card',
          previousLabel: 'Show previous screen card',
          showControls: true,
        },
        children: [...cards],
      },
    ],
  };
}

/*** Keep the narrow presentation in a swipeable, arrow-controlled Carousel below `md`. */
function createMobileCarousel(cards: readonly UiNode[]): UiNode {
  return {
    id: 'ankh-screen-browser-mobile',
    type: 'View',
    props: { gap: 's', when: { base: true, md: false } },
    children: [
      {
        id: 'ankh-screen-browser-hint',
        type: 'Text',
        props: { text: 'Swipe or use the arrows to browse screens.' },
      },
      {
        id: 'ankh-screen-carousel-frame',
        type: 'View',
        props: { height: 320 },
        children: [
          {
            id: 'ankh-screen-carousel',
            type: 'Carousel',
            props: {
              autoPlay: false,
              loop: false,
              nextLabel: 'Show next screen',
              previousLabel: 'Show previous screen',
              showArrows: true,
              showIndicators: true,
              transition: 'none',
            },
            children: [...cards],
          },
        ],
      },
    ],
  };
}

/*** Render one canonical screen identity as a card with its host-bound actions. */
function createCard(
  surface: 'desktop' | 'mobile',
  card: ScreenManagementCard,
  removal?: ScreenRemoval,
) {
  const id = `ankh-screen-card-${surface}-${card.id}`;
  const actions = [
    createButton(`ankh-screen-select-${surface}-${card.id}`, 'Edit screen', {
      capability: SCREEN_SELECTION_CAPABILITY,
      input: { screenId: { kind: 'literal', value: card.id } },
    }),
    ...(removal === undefined
      ? []
      : [
          createButton(`ankh-screen-remove-${surface}-${card.id}`, 'Remove', {
            capability: removal.capability,
            input: {
              projectId: { kind: 'literal', value: removal.projectId },
              revisionId: { kind: 'literal', value: removal.revisionId },
              screenId: { kind: 'literal', value: card.id },
            },
          }),
        ]),
  ];
  const node: UiNode = {
    id,
    type: 'Card',
    props: {
      description: card.description ?? `Canonical screen ID: ${card.id}`,
      title: card.title ?? card.name,
      tone: 'outline',
    },
    children: [
      { id: `${id}-identity`, type: 'Text', props: { text: card.id, variant: 'caption' } },
      {
        id: `${id}-actions`,
        type: 'View',
        props: { direction: 'row', gap: 's' },
        children: actions.map((action) => action.node),
      },
    ],
  };
  return { bindings: actions.map(({ binding }) => binding), node };
}

/*** Bind one button press to exactly one host capability request. */
function createButton(
  id: string,
  label: string,
  target: {
    readonly capability: Capability['id'];
    readonly input: Readonly<Record<string, { readonly kind: 'literal'; readonly value: string }>>;
  },
) {
  return {
    binding: { componentId: id, componentType: 'Button', events: { press: [{ target }] } },
    node: { id, type: 'Button', props: { children: label, size: 's', variant: 'outline' } },
  };
}
