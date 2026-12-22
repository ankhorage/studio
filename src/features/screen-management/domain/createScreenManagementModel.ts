import type { ScreenRegistry } from '@ankhorage/contracts';

export interface ScreenManagementCard {
  readonly description?: string;
  readonly id: string;
  readonly name: string;
  readonly title?: string;
}

export interface ScreenManagementModel {
  readonly cards: readonly ScreenManagementCard[];
  readonly ordering: 'unordered-registry';
}

/*** Project the canonical ScreenRegistry into presentation cards without assigning owner ordering semantics. */
export function createScreenManagementModel(screenRegistry: ScreenRegistry): ScreenManagementModel {
  return {
    cards: Object.values(screenRegistry)
      .map(({ description, id, name, title }) => ({
        ...(description === undefined ? {} : { description }),
        id,
        name,
        ...(title === undefined ? {} : { title }),
      }))
      .sort((left, right) => left.id.localeCompare(right.id)),
    ordering: 'unordered-registry',
  };
}
