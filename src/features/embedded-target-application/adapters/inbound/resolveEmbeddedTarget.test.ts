import { expect, test } from 'bun:test';

import { createTemplateArtifact, listTemplates, resolveTemplate } from '@ankhorage/templates';

import { resolveEmbeddedTarget } from './resolveEmbeddedTarget';

test('replaces the template preview source when a different published template is selected', () => {
  const [firstTemplate, secondTemplate] = listTemplates();
  const firstSelector = resolveTemplate(firstTemplate.category, firstTemplate.slug);
  const secondSelector = resolveTemplate(secondTemplate.category, secondTemplate.slug);
  const firstArtifact = createTemplateArtifact({
    category: firstSelector.category,
    slug: firstSelector.slug,
  });
  const secondArtifact = createTemplateArtifact({
    category: secondSelector.category,
    slug: secondSelector.slug,
  });
  const firstSource = resolveEmbeddedTarget({
    openProject: undefined,
    preview: true,
    resultSlot: 'selectedTemplate',
    value: { ...firstSelector, ...firstArtifact },
  });
  const secondSource = resolveEmbeddedTarget({
    openProject: undefined,
    preview: true,
    resultSlot: 'selectedTemplate',
    value: { ...secondSelector, ...secondArtifact },
  });

  expect(firstSource).toEqual({
    id: `template-preview:${firstSelector.category}/${firstSelector.slug}`,
    manifest: firstArtifact.manifest,
    revisionId: undefined,
  });
  expect(secondSource).toEqual({
    id: `template-preview:${secondSelector.category}/${secondSelector.slug}`,
    manifest: secondArtifact.manifest,
    revisionId: undefined,
  });
  expect(secondSource?.id).not.toBe(firstSource?.id);
  expect(secondSource?.manifest).not.toBe(firstSource?.manifest);
});
