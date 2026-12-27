import type { AppManifest } from '@ankhorage/contracts';

/*** List the screens one published template manifest declares, in authored order. */
export function summarizeTemplatePages({ screens }: Pick<AppManifest, 'screens'>) {
  return Object.values(screens).map(({ id, name, title }) => ({ id, title: title ?? name }));
}
