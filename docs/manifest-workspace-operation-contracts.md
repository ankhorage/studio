# Manifest workspace operation contracts

The root Studio workspace declares the merged #1169 API in `ankh.config.json`. Runtime capability identifiers are dotted and use the internal API registry identity: `api.studio-workspace.<operation-id>`.

| Capability                             | Method and path                   | Input                                         | Result slot       |
| -------------------------------------- | --------------------------------- | --------------------------------------------- | ----------------- |
| `api.studio-workspace.templates.list`  | `GET /templates`                  | none                                          | `templates`       |
| `api.studio-workspace.projects.list`   | `GET /projects`                   | none                                          | `projects`        |
| `api.studio-workspace.projects.create` | `POST /projects`                  | `{ name, template }`                          | `createdProject`  |
| `api.studio-workspace.projects.read`   | `GET /projects/:projectId`        | `{ projectId }`                               | `openProject`     |
| `api.studio-workspace.projects.save`   | `PUT /projects/:projectId`        | `{ projectId, expectedRevisionId, manifest }` | `savedProject`    |
| `api.studio-workspace.projects.reload` | `GET /projects/:projectId/reload` | `{ projectId }`                               | `reloadedProject` |
| `api.studio-workspace.projects.revision` | `GET /projects/:projectId/revisions/:revisionId` | `{ projectId, revisionId }`                | `previewRevision` |
| `api.studio-workspace.projects.restore` | `PUT /projects/:projectId/restore` | `{ projectId, expectedRevisionId, revisionId }` | `restoredProject` |
| `api.studio-workspace.projects.materialize` | `POST /projects/:projectId/revisions/:revisionId/materialize` | `{ projectId, revisionId }` | `materializedRevision` |

`templates.list` returns published template entries with their `{ category, slug }` selector. `projects.list` and `projects.create` return project summaries. `projects.create` delegates the verified selector to Projects, which retains canonical provenance with the project. `projects.read` and `projects.save` return the persisted project, including its draft revision; `projects.reload` returns its persisted manifest and immutable revisions; `projects.revision` reads one exact immutable revision. `projects.restore` compare-and-swaps the current draft revision and saves the selected revision as a new immutable revision. `projects.materialize` materializes that exact immutable revision through the canonical Projects materializer. `WorkspaceSnapshot` is not an API contract.

Legacy projects without persisted verified template provenance receive `project_materialization_unavailable`; Studio neither infers provenance nor accepts a transient Workspace selector for a stored revision.

## Published runtime baseline

`@ankhorage/contracts@27.0.1` and `@ankhorage/runtime@^5.7.8` validate and execute these canonical bindings. `@ankhorage/expo-runtime@^7.8.3` generates the published loopback operation transport, configured through `EXPO_PUBLIC_ANKH_LOCAL_RUNTIME_HOST_URL=http://127.0.0.1:3333`; it requires `@ankhorage/zora@^28.6.3`, which Studio satisfies with `^28.6.5`. Mutation bindings use Runtime's `input.body`, while parameterized project routes provide `projectId` separately. No Studio transport or compatibility implementation is permitted.
