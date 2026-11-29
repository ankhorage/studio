import { Button } from '@ankhorage/zora/web/button';
import { Card } from '@ankhorage/zora/web/card';
import { Heading } from '@ankhorage/zora/web/heading';
import { Screen } from '@ankhorage/zora/web/screen';
import { Text } from '@ankhorage/zora/web/text';
import { TextInput } from '@ankhorage/zora/web/text-input';
import { useEffect, useState } from 'react';

type Project = Readonly<{ id: string; name: string; revisionId: string | null; updatedAt: string }>;
type Template = Readonly<{ category: string; name: string; slug: string }>;
const apiBase = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:3333';

/** Render the minimal ZORA Studio workspace backed by the local Projects host. */
export default function StudioWorkspaceScreen() {
  const [projects, setProjects] = useState<readonly Project[]>([]);
  const [templates, setTemplates] = useState<readonly Template[]>([]);
  const [name, setName] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<Template | undefined>();
  const [openProject, setOpenProject] = useState<Project | undefined>();
  const [status, setStatus] = useState('Loading workspace…');
  const loadAsync = async () => {
    const [projectResponse, templateResponse] = await Promise.all([
      fetch(`${apiBase}/projects`),
      fetch(`${apiBase}/templates`),
    ]);
    if (!projectResponse.ok || !templateResponse.ok) throw new Error('Studio API is unavailable.');
    setProjects((await projectResponse.json()) as readonly Project[]);
    const availableTemplates = (await templateResponse.json()) as readonly Template[];
    setTemplates(availableTemplates);
    setSelectedTemplate((current) => current ?? availableTemplates[0]);
    setStatus('Workspace ready.');
  };
  useEffect(() => {
    queueMicrotask(() => {
      void loadAsync().catch((error: unknown) =>
        setStatus(error instanceof Error ? error.message : 'Load failed.'),
      );
    });
  }, []);
  const createAsync = async () => {
    const response = await fetch(`${apiBase}/projects`, {
      body: JSON.stringify({ name, template: selectedTemplate }),
      headers: { 'content-type': 'application/json' },
      method: 'POST',
    });
    if (!response.ok) throw new Error('Create failed.');
    const project = (await response.json()) as Project;
    setName('');
    setOpenProject(project);
    await loadAsync();
    setStatus('Project persisted in the local Projects repository.');
  };
  const openAsync = async (project: Project) => {
    const response = await fetch(`${apiBase}/projects/${encodeURIComponent(project.id)}`);
    if (!response.ok) throw new Error('Open failed.');
    const loaded = (await response.json()) as {
      id: string;
      manifest: { draft: { revisionId: string } | null };
      name: string;
      updatedAt: string;
    };
    setOpenProject({
      id: loaded.id,
      name: loaded.name,
      revisionId: loaded.manifest.draft?.revisionId ?? null,
      updatedAt: loaded.updatedAt,
    });
    setStatus(`Opened ${loaded.name}.`);
  };
  const saveAndReloadAsync = async () => {
    if (openProject?.revisionId === null || openProject === undefined) return;
    const current = await fetch(`${apiBase}/projects/${encodeURIComponent(openProject.id)}`);
    if (!current.ok) throw new Error('Load before save failed.');
    const project = (await current.json()) as {
      manifest: { draft: { manifest: unknown; revisionId: string } | null };
    };
    if (project.manifest.draft === null) throw new Error('Project has no saved manifest.');
    const saved = await fetch(`${apiBase}/projects/${encodeURIComponent(openProject.id)}`, {
      body: JSON.stringify({
        expectedRevisionId: project.manifest.draft.revisionId,
        manifest: project.manifest.draft.manifest,
      }),
      headers: { 'content-type': 'application/json' },
      method: 'PUT',
    });
    if (!saved.ok) throw new Error('Save failed.');
    const reloaded = await fetch(
      `${apiBase}/projects/${encodeURIComponent(openProject.id)}/reload`,
    );
    if (!reloaded.ok) throw new Error('Reload failed.');
    const manifest = (await reloaded.json()) as { draft: { revisionId: string } | null };
    setOpenProject((currentProject) =>
      currentProject === undefined
        ? currentProject
        : { ...currentProject, revisionId: manifest.draft?.revisionId ?? null },
    );
    setStatus('Saved and reloaded the immutable project manifest.');
    await loadAsync();
  };
  return (
    <Screen scroll width="default">
      <Heading level={1} size="h1">
        Ankhorage Studio
      </Heading>
      <Text variant="lead">{status}</Text>
      <Card title="New project">
        <TextInput value={name} onChangeText={setName} placeholder="Project name" />
        <Text variant="caption">
          {selectedTemplate === undefined
            ? 'Loading published templates…'
            : `Template: ${selectedTemplate.name} (${selectedTemplate.category}/${selectedTemplate.slug})`}
        </Text>
        <Button
          disabled={selectedTemplate === undefined || name.trim().length === 0}
          onPress={() =>
            void createAsync().catch((error: unknown) =>
              setStatus(error instanceof Error ? error.message : 'Create failed.'),
            )
          }
        >
          Create project
        </Button>
      </Card>
      <Card title="Published templates">
        {templates.map((template) => (
          <Button
            key={`${template.category}/${template.slug}`}
            onPress={() => setSelectedTemplate(template)}
            variant={selectedTemplate?.slug === template.slug ? 'solid' : 'outline'}
          >
            {template.name} · {template.category}/{template.slug}
          </Button>
        ))}
      </Card>
      <Card title="Projects">
        {projects.length === 0 ? (
          <Text>No projects yet.</Text>
        ) : (
          projects.map((project) => (
            <Button key={project.id} onPress={() => void openAsync(project)} variant="outline">
              {project.name} · {project.id}
            </Button>
          ))
        )}
      </Card>
      {openProject === undefined ? null : (
        <Card title={`Open project: ${openProject.name}`}>
          <Text variant="caption">Revision: {openProject.revisionId ?? 'not saved'}</Text>
          <Button onPress={() => void saveAndReloadAsync()} variant="outline">
            Save and reload
          </Button>
        </Card>
      )}
    </Screen>
  );
}
