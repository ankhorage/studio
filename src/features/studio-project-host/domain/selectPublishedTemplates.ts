import { APP_CATEGORIES, listTemplates, searchTemplates } from '@ankhorage/templates';

type TemplateListParameters = Readonly<Record<string, string | readonly string[] | undefined>>;

/*** Select published catalog entries for a listing request, or refuse unknown filter values. */
export function selectPublishedTemplates(
  parameters: TemplateListParameters,
): ReturnType<typeof listTemplates> | undefined {
  const { category, distinct, query } = parameters;
  if (distinct !== undefined) return distinct === 'category' ? listFirstPerCategory() : undefined;
  const publishedCategory = APP_CATEGORIES.find((candidate) => candidate === category);
  if (category !== undefined && category !== '' && publishedCategory === undefined)
    return undefined;
  if (typeof query !== 'string' || query.trim().length === 0)
    return listTemplates(publishedCategory);
  const matches = searchTemplates(query);
  return publishedCategory === undefined
    ? matches
    : matches.filter((template) => template.category === publishedCategory);
}

/*** Keep one entry for every category that has a published template, in catalog order. */
function listFirstPerCategory(): ReturnType<typeof listTemplates> {
  return listTemplates().filter(
    (template, index, templates) =>
      templates.findIndex((candidate) => candidate.category === template.category) === index,
  );
}
