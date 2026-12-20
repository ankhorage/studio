import type { ProjectTemplateSelection } from '@ankhorage/projects';
import { listTemplates } from '@ankhorage/templates';

export type PublishedTemplate = ProjectTemplateSelection;

/*** Read one published template selector from an untrusted host request value. */
export function readPublishedTemplate(value: unknown): PublishedTemplate | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const candidate = value as { category?: unknown; slug?: unknown };
  if (typeof candidate.category !== 'string' || typeof candidate.slug !== 'string')
    return undefined;
  const template = listTemplates().find(
    (template) => template.category === candidate.category && template.slug === candidate.slug,
  );
  return template === undefined ? undefined : { category: template.category, slug: template.slug };
}
