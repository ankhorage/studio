# Manifest workspace operation contracts

The root Studio workspace must declare these operation identities in `ankh.config.json` and bind them through the published Runtime capability convention.

| Capability                        | Method and path                  | Input                                                          | Output                                                                    |
| --------------------------------- | -------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `api.studio.load`                 | `GET /workspace`                 | none                                                           | `WorkspaceSnapshot`                                                       |
| `api.studio.createProject`        | `POST /projects`                 | `{ name: string, template: TemplateSelector }`                 | `WorkspaceSnapshot` with the created project as `openProject`             |
| `api.studio.openProject`          | `GET /projects/{id}`             | `{ id: string }`                                               | `WorkspaceSnapshot` with the persisted project as `openProject`           |
| `api.studio.saveAndReloadProject` | `PUT /projects/{id}/save-reload` | `{ id: string, expectedRevisionId: string, manifest: object }` | `WorkspaceSnapshot` with the reloaded immutable revision as `openProject` |

`TemplateSelector` is `{ category: string, slug: string }`. A template list item is `{ category: string, name: string, slug: string }`. A project summary is `{ id: string, name: string, revisionId: string | null, updatedAt: string }`. `openProject` additionally carries the persisted draft manifest required by Save & Reload. `WorkspaceSnapshot` is `{ templates: Template[], projects: ProjectSummary[], openProject: OpenProject | null }`.

## Published-owner blocker

The installed published pair is not capable of expressing this workspace through one validated manifest:

- `@ankhorage/contracts@26.20.1` validates only the retired binding format (`kind: operation|state|context|event`, `source`, and operation references). Its canonical `parseAppManifest` rejects the Runtime capability-expression format.
- `@ankhorage/runtime@5.7.4` executes only capability expressions (`capability`, `result`, `value`) in `runtimeBindings` and `runtimeActionRegistry`; those are rejected by the published Contracts parser.
- `@ankhorage/expo-runtime@7.7.4` generates a fail-closed API transport unless an authenticated host is configured. The local Studio API requires a published, unauthenticated local-host operation transport or an explicitly supported local-host configuration.

Owners must publish aligned Contracts and Runtime binding contracts, plus an Expo Runtime local-host transport configuration. Until then, declaring the workspace bindings in `ankh.config.json` would either fail canonical validation or fail at Runtime. No Studio compatibility renderer, generator, state engine, or transport is permitted.
