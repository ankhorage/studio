import { listTemplates } from '@ankhorage/templates';

export type PublishedTemplate = Readonly<{ category: string; slug: string }>;

/*** Read one published template selector from an untrusted host request value. */
export function readPublishedTemplate(value: unknown): PublishedTemplate | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const candidate = value as { category?: unknown; slug?: unknown };
  if (typeof candidate.category !== 'string' || typeof candidate.slug !== 'string')
    return undefined;
  return listTemplates().some(
    (template) => template.category === candidate.category && template.slug === candidate.slug,
  )
    ? { category: candidate.category, slug: candidate.slug }
    : undefined;
}
