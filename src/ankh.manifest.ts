import type { AppManifest } from '@ankhorage/contracts';

/** Generated from ankh.config.json. Do not edit manually. */
const manifest: AppManifest = {
  metadata: {
    category: 'developer_tools',
    name: 'Ankhorage Studio',
    slug: 'ankhorage-studio',
    themeId: 'studio-default',
    version: '1.0.0',
  },
  themes: {
    'studio-default': {
      id: 'studio-default',
      name: 'Studio Default',
      light: {
        harmony: 'analogous',
        primaryColor: '#5B21E6',
      },
      dark: {
        harmony: 'analogous',
        primaryColor: '#C4A7E7',
      },
    },
  },
  activeThemeId: 'studio-default',
  activeThemeMode: 'light',
  state: {
    provider: 'legend',
    persistence: {
      paths: ['workspace.currentProject'],
    },
  },
  localStores: {
    stores: {
      'app-state': {
        protection: 'ordinary',
        providers: {
          web: {
            provider: 'indexed-db',
          },
        },
      },
    },
    consumers: {
      state: {
        protection: 'ordinary',
        store: 'app-state',
      },
    },
  },
  infra: {
    environments: {
      local: {
        deployment: {
          compute: {
            provider: 'local',
          },
          runtime: {
            provider: 'minikube',
          },
        },
      },
    },
    apis: {
      'studio-workspace': {
        id: 'studio-workspace',
        origin: 'internal',
        protocol: 'rest',
        basePath: '/',
        endpoints: {
          templates: {
            id: 'templates',
            kind: 'http',
            path: '/templates',
            operations: {
              'templates.list': {
                id: 'templates.list',
                protocol: 'http',
                intent: 'action',
                method: 'GET',
                path: '/templates',
                request: {
                  parameters: [
                    {
                      name: 'query',
                      location: 'query',
                      required: false,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'category',
                      location: 'query',
                      required: false,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'distinct',
                      location: 'query',
                      required: false,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['category', 'categoryLabel', 'name', 'selector', 'slug'],
                      properties: {
                        category: {
                          type: 'string',
                        },
                        name: {
                          type: 'string',
                        },
                        slug: {
                          type: 'string',
                        },
                        selector: {
                          type: 'string',
                        },
                        categoryLabel: {
                          type: 'string',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          template: {
            id: 'template',
            kind: 'http',
            path: '/templates/:category/:slug',
            operations: {
              'templates.inspect': {
                id: 'templates.inspect',
                protocol: 'http',
                intent: 'action',
                method: 'GET',
                path: '/templates/:category/:slug',
                request: {
                  parameters: [
                    {
                      name: 'category',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'slug',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    type: 'object',
                    required: ['assets', 'category', 'manifest', 'name', 'selector', 'slug'],
                    properties: {
                      assets: {
                        type: 'array',
                        items: {
                          type: 'object',
                        },
                      },
                      category: {
                        type: 'string',
                      },
                      manifest: {
                        type: 'object',
                      },
                      name: {
                        type: 'string',
                      },
                      selector: {
                        type: 'string',
                      },
                      slug: {
                        type: 'string',
                      },
                    },
                  },
                },
              },
            },
          },
          projects: {
            id: 'projects',
            kind: 'http',
            path: '/projects',
            operations: {
              'projects.list': {
                id: 'projects.list',
                protocol: 'http',
                intent: 'read',
                method: 'GET',
                path: '/projects',
                request: {
                  parameters: [
                    {
                      name: 'query',
                      location: 'query',
                      required: false,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    type: 'array',
                    items: {
                      ref: {
                        id: 'ProjectSummary',
                      },
                    },
                  },
                },
              },
              'projects.create': {
                id: 'projects.create',
                protocol: 'http',
                intent: 'create',
                method: 'POST',
                path: '/projects',
                request: {
                  contentType: 'application/json',
                  parameters: [
                    {
                      name: 'name',
                      location: 'body',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'template',
                      location: 'body',
                      required: true,
                      schema: {
                        ref: {
                          id: 'TemplateSelector',
                        },
                      },
                    },
                  ],
                },
                response: {
                  status: 201,
                  schema: {
                    ref: {
                      id: 'ProjectSummary',
                    },
                  },
                },
              },
            },
          },
          project: {
            id: 'project',
            kind: 'http',
            path: '/projects/:projectId',
            operations: {
              'projects.read': {
                id: 'projects.read',
                protocol: 'http',
                intent: 'read',
                method: 'GET',
                path: '/projects/:projectId',
                request: {
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    ref: {
                      id: 'Project',
                    },
                  },
                },
              },
              'projects.save': {
                id: 'projects.save',
                protocol: 'http',
                intent: 'update',
                method: 'PUT',
                path: '/projects/:projectId',
                request: {
                  contentType: 'application/json',
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'expectedRevisionId',
                      location: 'body',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'manifest',
                      location: 'body',
                      required: true,
                      schema: {
                        type: 'object',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    ref: {
                      id: 'Project',
                    },
                  },
                },
              },
              'projects.delete': {
                id: 'projects.delete',
                protocol: 'http',
                intent: 'delete',
                method: 'DELETE',
                path: '/projects/:projectId',
                request: {
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    ref: {
                      id: 'ProjectSummary',
                    },
                  },
                },
              },
            },
          },
          'project-reload': {
            id: 'project-reload',
            kind: 'http',
            path: '/projects/:projectId/reload',
            operations: {
              'projects.reload': {
                id: 'projects.reload',
                protocol: 'http',
                intent: 'read',
                method: 'GET',
                path: '/projects/:projectId/reload',
                request: {
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    ref: {
                      id: 'ProjectManifest',
                    },
                  },
                },
              },
            },
          },
          'project-revision': {
            id: 'project-revision',
            kind: 'http',
            path: '/projects/:projectId/revisions/:revisionId',
            operations: {
              'projects.revision': {
                id: 'projects.revision',
                protocol: 'http',
                intent: 'read',
                method: 'GET',
                path: '/projects/:projectId/revisions/:revisionId',
                request: {
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'revisionId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    ref: {
                      id: 'ProjectManifestRevision',
                    },
                  },
                },
              },
            },
          },
          'project-restore': {
            id: 'project-restore',
            kind: 'http',
            path: '/projects/:projectId/restore',
            operations: {
              'projects.restore': {
                id: 'projects.restore',
                protocol: 'http',
                intent: 'update',
                method: 'PUT',
                path: '/projects/:projectId/restore',
                request: {
                  contentType: 'application/json',
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'expectedRevisionId',
                      location: 'body',
                      required: true,
                      schema: {
                        type: ['string', 'null'],
                      },
                    },
                    {
                      name: 'revisionId',
                      location: 'body',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    ref: {
                      id: 'Project',
                    },
                  },
                },
              },
            },
          },
          'project-materialization': {
            id: 'project-materialization',
            kind: 'http',
            path: '/projects/:projectId/revisions/:revisionId/materialize',
            operations: {
              'projects.materialize': {
                id: 'projects.materialize',
                protocol: 'http',
                intent: 'action',
                method: 'POST',
                path: '/projects/:projectId/revisions/:revisionId/materialize',
                request: {
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'revisionId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    ref: {
                      id: 'ProjectManifestRevision',
                    },
                  },
                },
              },
            },
          },
          'project-update-status': {
            id: 'project-update-status',
            kind: 'http',
            path: '/projects/:projectId/updates/status',
            operations: {
              'apm.status': {
                id: 'apm.status',
                protocol: 'http',
                intent: 'action',
                method: 'GET',
                path: '/projects/:projectId/updates/status',
                request: {
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    type: 'object',
                  },
                },
              },
            },
          },
          'project-update-plan': {
            id: 'project-update-plan',
            kind: 'http',
            path: '/projects/:projectId/updates/plan',
            operations: {
              'apm.plan': {
                id: 'apm.plan',
                protocol: 'http',
                intent: 'action',
                method: 'POST',
                path: '/projects/:projectId/updates/plan',
                request: {
                  contentType: 'application/json',
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'body',
                      location: 'body',
                      required: false,
                      schema: {
                        type: 'object',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    type: 'object',
                  },
                },
              },
            },
          },
          'project-update-apply': {
            id: 'project-update-apply',
            kind: 'http',
            path: '/projects/:projectId/updates/apply',
            operations: {
              'apm.apply': {
                id: 'apm.apply',
                protocol: 'http',
                intent: 'action',
                method: 'POST',
                path: '/projects/:projectId/updates/apply',
                request: {
                  contentType: 'application/json',
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'body',
                      location: 'body',
                      required: true,
                      schema: {
                        type: 'object',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    type: 'object',
                  },
                },
              },
            },
          },
          'project-update-verify': {
            id: 'project-update-verify',
            kind: 'http',
            path: '/projects/:projectId/updates/verify',
            operations: {
              'apm.verify': {
                id: 'apm.verify',
                protocol: 'http',
                intent: 'action',
                method: 'POST',
                path: '/projects/:projectId/updates/verify',
                request: {
                  contentType: 'application/json',
                  parameters: [
                    {
                      name: 'projectId',
                      location: 'path',
                      required: true,
                      schema: {
                        type: 'string',
                      },
                    },
                    {
                      name: 'body',
                      location: 'body',
                      required: true,
                      schema: {
                        type: 'object',
                      },
                    },
                  ],
                },
                response: {
                  status: 200,
                  schema: {
                    type: 'object',
                  },
                },
              },
            },
          },
          'project-media': {
            id: 'project-media',
            kind: 'http',
            path: '/projects/:projectId/revisions/:revisionId/media',
            operations: {
              'storage.upload': {
                id: 'storage.upload',
                protocol: 'http',
                intent: 'action',
                method: 'POST',
              },
            },
          },
          'project-media-asset': {
            id: 'project-media-asset',
            kind: 'http',
            path: '/projects/:projectId/revisions/:revisionId/media/:mediaId',
            operations: {
              'storage.resolve': {
                id: 'storage.resolve',
                protocol: 'http',
                intent: 'read',
                method: 'GET',
              },
              'templates.manifest.media.remove': {
                id: 'templates.manifest.media.remove',
                protocol: 'http',
                intent: 'action',
                method: 'DELETE',
              },
            },
          },
        },
        schemas: {
          TemplateSelector: {
            type: 'object',
            required: ['category', 'slug'],
            properties: {
              category: {
                type: 'string',
              },
              slug: {
                type: 'string',
              },
            },
          },
          ProjectSummary: {
            type: 'object',
            required: ['id', 'name', 'revisionId', 'updatedAt'],
            properties: {
              id: {
                type: 'string',
              },
              name: {
                type: 'string',
              },
              revisionId: {
                type: ['string', 'null'],
              },
              updatedAt: {
                type: 'string',
              },
            },
          },
          Project: {
            type: 'object',
            required: ['id', 'manifest', 'name', 'updatedAt'],
            properties: {
              id: {
                type: 'string',
              },
              name: {
                type: 'string',
              },
              updatedAt: {
                type: 'string',
              },
              manifest: {
                ref: {
                  id: 'ProjectManifest',
                },
              },
            },
          },
          ProjectManifest: {
            type: 'object',
            required: ['draft'],
            properties: {
              draft: {
                type: ['object', 'null'],
                properties: {
                  manifest: {
                    type: 'object',
                  },
                  revisionId: {
                    type: 'string',
                  },
                },
              },
              revisions: {
                type: 'array',
                items: {
                  ref: {
                    id: 'ProjectManifestRevision',
                  },
                },
              },
            },
          },
          ProjectManifestRevision: {
            type: 'object',
            required: ['id', 'manifest', 'savedAt'],
            properties: {
              id: {
                type: 'string',
              },
              manifest: {
                type: 'object',
              },
              savedAt: {
                type: 'string',
              },
            },
          },
        },
        handlers: {
          'templates.list': {
            operationId: 'templates.list',
            capability: 'templates.list',
          },
          'templates.inspect': {
            operationId: 'templates.inspect',
            capability: 'templates.inspect',
          },
          'projects.list': {
            operationId: 'projects.list',
            capability: 'projects.list',
          },
          'projects.create': {
            operationId: 'projects.create',
            capability: 'projects.create',
          },
          'projects.read': {
            operationId: 'projects.read',
            capability: 'projects.read',
          },
          'projects.save': {
            operationId: 'projects.save',
            capability: 'projects.save',
          },
          'projects.delete': {
            operationId: 'projects.delete',
            capability: 'projects.delete',
          },
          'projects.reload': {
            operationId: 'projects.reload',
            capability: 'projects.reload',
          },
          'projects.revision': {
            operationId: 'projects.revision',
            capability: 'projects.revision',
          },
          'projects.restore': {
            operationId: 'projects.restore',
            capability: 'projects.restore',
          },
          'projects.materialize': {
            operationId: 'projects.materialize',
            capability: 'projects.materialize',
          },
          'apm.status': {
            operationId: 'apm.status',
            capability: 'apm.status',
          },
          'apm.plan': {
            operationId: 'apm.plan',
            capability: 'apm.plan',
          },
          'apm.apply': {
            operationId: 'apm.apply',
            capability: 'apm.apply',
          },
          'apm.verify': {
            operationId: 'apm.verify',
            capability: 'apm.verify',
          },
          'storage.upload': {
            operationId: 'storage.upload',
            capability: 'storage.upload',
          },
          'storage.resolve': {
            operationId: 'storage.resolve',
            capability: 'storage.resolve',
          },
          'templates.manifest.media.remove': {
            operationId: 'templates.manifest.media.remove',
            capability: 'templates.manifest.media.remove',
          },
        },
      },
    },
    modules: {},
  },
  navigator: {
    type: 'stack',
    initialRouteName: 'index',
    routes: [
      {
        name: 'index',
        path: '/',
        screenId: 'studio-workspace',
      },
      {
        expoRouterPath: 'projects/[projectId]',
        name: 'project-studio',
        path: '/projects/[projectId]',
        screenId: 'studio-project',
      },
      {
        expoRouterPath: 'projects/[projectId]/build',
        name: 'project-build',
        path: '/projects/[projectId]/build',
        screenId: 'studio-build',
      },
      {
        expoRouterPath: 'projects/[projectId]/release',
        name: 'project-release',
        path: '/projects/[projectId]/release',
        screenId: 'studio-release',
      },
      {
        expoRouterPath: 'projects/[projectId]/operate',
        name: 'project-operate',
        path: '/projects/[projectId]/operate',
        screenId: 'studio-operate',
      },
      {
        expoRouterPath: 'projects/[projectId]/process-engine',
        name: 'project-process-engine',
        path: '/projects/[projectId]/process-engine',
        screenId: 'studio-process-engine',
      },
    ],
  },
  screens: {
    'studio-workspace': {
      id: 'studio-workspace',
      name: 'Studio Workspace',
      title: 'Studio',
      description: 'Projects and templates workspace.',
      dataLoaders: [
        {
          capability: 'api.studio-workspace.templates.list',
          input: {
            query: {
              kind: 'state',
              path: {
                kind: 'literal',
                value: 'templateSearch',
              },
            },
            category: {
              kind: 'state',
              path: {
                kind: 'literal',
                value: 'templateCategory',
              },
            },
          },
          result: 'templates',
        },
        {
          capability: 'api.studio-workspace.templates.list',
          input: {
            distinct: {
              kind: 'literal',
              value: 'category',
            },
          },
          result: 'templateCategories',
        },
        {
          capability: 'api.studio-workspace.projects.list',
          input: {
            query: {
              kind: 'state',
              path: {
                kind: 'literal',
                value: 'projectSearch',
              },
            },
          },
          result: 'projects',
        },
      ],
      root: {
        id: 'studio-workspace-root',
        type: 'Screen',
        props: {
          width: 'wide',
        },
        children: [
          {
            id: 'studio-workspace-content',
            type: 'View',
            props: {
              gap: 'l',
              p: 'md',
            },
            children: [
              {
                id: 'workspace-header',
                type: 'View',
                props: {
                  gap: 'xs',
                },
                children: [
                  {
                    id: 'studio-heading',
                    type: 'Heading',
                    props: {
                      level: 1,
                      size: 'h2',
                      text: 'Projects',
                    },
                  },
                  {
                    id: 'studio-description',
                    type: 'Text',
                    props: {
                      emphasis: 'muted',
                      text: 'Create, organize, and manage your app projects, from idea to build.',
                    },
                  },
                ],
              },
              {
                id: 'workspace-actions',
                type: 'View',
                props: {
                  direction: {
                    base: 'column',
                    md: 'row',
                  },
                  gap: 'md',
                },
                children: [
                  {
                    id: 'workspace-create-action',
                    type: 'View',
                    props: {
                      gap: 'xs',
                      flex: {
                        md: 1,
                      },
                    },
                    children: [
                      {
                        id: 'workspace-create-project',
                        type: 'Button',
                        props: {
                          children: 'Create Project',
                          leadingIcon: {
                            name: 'add-outline',
                          },
                          size: 'l',
                        },
                      },
                      {
                        id: 'workspace-create-caption',
                        type: 'Text',
                        props: {
                          emphasis: 'muted',
                          text: 'Start a new project from a published template.',
                          variant: 'caption',
                        },
                      },
                    ],
                  },
                  {
                    id: 'workspace-templates-action',
                    type: 'View',
                    props: {
                      gap: 'xs',
                      flex: {
                        md: 1,
                      },
                    },
                    children: [
                      {
                        id: 'workspace-open-templates',
                        type: 'Button',
                        props: {
                          children: 'Templates',
                          leadingIcon: {
                            name: 'layers-outline',
                          },
                          variant: 'outline',
                          size: 'l',
                        },
                      },
                      {
                        id: 'workspace-templates-caption',
                        type: 'Text',
                        props: {
                          emphasis: 'muted',
                          text: 'Choose a template to get started.',
                          variant: 'caption',
                        },
                      },
                    ],
                  },
                ],
              },
              {
                id: 'workspace-tabs',
                type: 'Tabs',
                props: {
                  value: 'projects',
                },
                children: [
                  {
                    id: 'workspace-tab-list',
                    type: 'TabList',
                    children: [
                      {
                        id: 'workspace-tab-projects',
                        type: 'Tab',
                        props: {
                          label: 'Projects',
                          value: 'projects',
                        },
                      },
                      {
                        id: 'workspace-tab-templates',
                        type: 'Tab',
                        props: {
                          label: 'Templates',
                          value: 'templates',
                        },
                      },
                    ],
                  },
                  {
                    id: 'projects-panel',
                    type: 'TabPanel',
                    props: {
                      pt: 'm',
                      value: 'projects',
                    },
                    children: [
                      {
                        id: 'projects-content',
                        type: 'View',
                        props: {
                          gap: 'l',
                        },
                        children: [
                          {
                            id: 'project-search',
                            type: 'SearchInput',
                            props: {
                              placeholder: 'Search projects by name',
                              value: '',
                            },
                          },
                          {
                            id: 'projects-list',
                            type: 'Grid',
                            repeat: {
                              source: {
                                capability: 'api.studio-workspace.projects.list',
                                result: 'projects',
                              },
                              itemAlias: 'project',
                              keyPath: 'id',
                              empty: [
                                {
                                  id: 'projects-empty',
                                  type: 'Text',
                                  props: {
                                    text: 'No projects yet. Choose a template to create your first one.',
                                    variant: 'caption',
                                  },
                                },
                              ],
                            },
                            children: [
                              {
                                id: 'project-summary-card',
                                type: 'Card',
                                props: {
                                  tone: 'outline',
                                },
                                children: [
                                  {
                                    id: 'project-revision',
                                    type: 'Text',
                                    props: {
                                      text: 'Loading current revision…',
                                      variant: 'caption',
                                    },
                                  },
                                  {
                                    id: 'project-actions',
                                    type: 'View',
                                    props: {
                                      direction: 'row',
                                      gap: 's',
                                      wrap: 'wrap',
                                    },
                                    children: [
                                      {
                                        id: 'project-open',
                                        type: 'Button',
                                        props: {
                                          children: 'Open project',
                                          size: 's',
                                        },
                                      },
                                      {
                                        id: 'project-delete-request',
                                        type: 'Button',
                                        props: {
                                          children: 'Delete project',
                                          size: 's',
                                          variant: 'ghost',
                                        },
                                      },
                                    ],
                                  },
                                ],
                              },
                            ],
                            props: {
                              gap: 'm',
                              minItemWidth: 250,
                            },
                          },
                          {
                            id: 'choose-template-card',
                            type: 'Card',
                            props: {
                              description:
                                'Start from a published template and create a new project.',
                              title: 'Choose a template',
                              tone: 'subtle',
                            },
                            children: [
                              {
                                id: 'choose-template',
                                type: 'Button',
                                props: {
                                  children: 'Browse templates',
                                  trailingIcon: {
                                    name: 'arrow-forward-outline',
                                  },
                                  variant: 'soft',
                                },
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                  {
                    id: 'templates-panel',
                    type: 'TabPanel',
                    props: {
                      pt: 'm',
                      value: 'templates',
                    },
                    children: [
                      {
                        id: 'templates-content',
                        type: 'View',
                        props: {
                          gap: 'l',
                        },
                        children: [
                          {
                            id: 'template-picker-header',
                            type: 'View',
                            props: {
                              direction: {
                                base: 'column',
                                lg: 'row',
                              },
                              gap: 'l',
                            },
                            children: [
                              {
                                id: 'template-picker-intro',
                                type: 'View',
                                props: {
                                  gap: 'xs',
                                  flex: {
                                    lg: 1,
                                  },
                                },
                                children: [
                                  {
                                    id: 'studio-empty-heading',
                                    type: 'Heading',
                                    props: {
                                      level: 2,
                                      size: 'h2',
                                      text: 'Template Picker',
                                    },
                                  },
                                  {
                                    id: 'studio-empty-description',
                                    type: 'Text',
                                    props: {
                                      emphasis: 'muted',
                                      text: 'Choose a starting point and preview it live.',
                                    },
                                  },
                                ],
                              },
                              {
                                id: 'template-steps',
                                type: 'View',
                                props: {
                                  when: {
                                    base: false,
                                    lg: true,
                                  },
                                  direction: 'row',
                                  gap: 'l',
                                  flex: {
                                    lg: 1,
                                  },
                                },
                                children: [
                                  {
                                    id: 'template-step-browse',
                                    type: 'View',
                                    props: {
                                      flex: 1,
                                      gap: 'xs',
                                    },
                                    children: [
                                      {
                                        id: 'template-step-browse-title',
                                        type: 'Text',
                                        props: {
                                          text: 'Browse templates',
                                          weight: 'semiBold',
                                        },
                                      },
                                      {
                                        id: 'template-step-browse-description',
                                        type: 'Text',
                                        props: {
                                          emphasis: 'muted',
                                          text: 'Explore the published catalog',
                                          variant: 'caption',
                                        },
                                      },
                                    ],
                                  },
                                  {
                                    id: 'template-step-preview',
                                    type: 'View',
                                    props: {
                                      flex: 1,
                                      gap: 'xs',
                                    },
                                    children: [
                                      {
                                        id: 'template-step-preview-title',
                                        type: 'Text',
                                        props: {
                                          text: 'Preview instantly',
                                          weight: 'semiBold',
                                        },
                                      },
                                      {
                                        id: 'template-step-preview-description',
                                        type: 'Text',
                                        props: {
                                          emphasis: 'muted',
                                          text: 'See it before you create',
                                          variant: 'caption',
                                        },
                                      },
                                    ],
                                  },
                                  {
                                    id: 'template-step-create',
                                    type: 'View',
                                    props: {
                                      flex: 1,
                                      gap: 'xs',
                                    },
                                    children: [
                                      {
                                        id: 'template-step-create-title',
                                        type: 'Text',
                                        props: {
                                          text: 'Create from template',
                                          weight: 'semiBold',
                                        },
                                      },
                                      {
                                        id: 'template-step-create-description',
                                        type: 'Text',
                                        props: {
                                          emphasis: 'muted',
                                          text: 'Start a new project',
                                          variant: 'caption',
                                        },
                                      },
                                    ],
                                  },
                                ],
                              },
                            ],
                          },
                          {
                            id: 'template-search',
                            type: 'SearchInput',
                            props: {
                              placeholder: 'Search templates by name or category',
                              value: '',
                            },
                          },
                          {
                            id: 'template-picker-body',
                            type: 'View',
                            props: {
                              direction: {
                                base: 'column',
                                lg: 'row',
                              },
                              gap: 'l',
                            },
                            children: [
                              {
                                id: 'template-category-filter',
                                type: 'View',
                                props: {
                                  direction: {
                                    base: 'row',
                                    lg: 'column',
                                  },
                                  gap: 's',
                                  wrap: 'wrap',
                                  align: {
                                    base: 'center',
                                    lg: 'flex-start',
                                  },
                                  flex: {
                                    lg: 3,
                                  },
                                  minWidth: 0,
                                },
                                children: [
                                  {
                                    id: 'template-category-heading-frame',
                                    type: 'View',
                                    props: {
                                      when: {
                                        base: false,
                                        lg: true,
                                      },
                                    },
                                    children: [
                                      {
                                        id: 'template-category-heading',
                                        type: 'Heading',
                                        props: {
                                          level: 3,
                                          size: 'h4',
                                          text: 'Templates',
                                        },
                                      },
                                    ],
                                  },
                                  {
                                    id: 'template-category-all',
                                    type: 'Chip',
                                    props: {
                                      children: 'All',
                                      selected: true,
                                    },
                                  },
                                  {
                                    id: 'template-categories',
                                    type: 'ChipGroup',
                                    props: {
                                      items: [],
                                    },
                                  },
                                ],
                              },
                              {
                                id: 'template-catalog',
                                type: 'View',
                                props: {
                                  gap: 'm',
                                  flex: {
                                    lg: 9,
                                  },
                                  minWidth: 0,
                                },
                                children: [
                                  {
                                    id: 'template-browse-heading',
                                    type: 'Heading',
                                    props: {
                                      level: 3,
                                      size: 'h4',
                                      text: 'Browse templates',
                                    },
                                  },
                                  {
                                    id: 'templates-rail',
                                    type: 'ContentRail',
                                    props: {
                                      accessibilityLabel: 'Published template catalog',
                                      itemSize: 'responsive',
                                      peek: 32,
                                      showControls: true,
                                    },
                                    children: [
                                      {
                                        id: 'template-card',
                                        type: 'Card',
                                        props: {
                                          tone: 'outline',
                                        },
                                        children: [
                                          {
                                            id: 'template-select',
                                            type: 'Button',
                                            props: {
                                              children: 'Select template',
                                              variant: 'outline',
                                            },
                                          },
                                        ],
                                      },
                                    ],
                                    repeat: {
                                      source: {
                                        capability: 'api.studio-workspace.templates.list',
                                        result: 'templates',
                                      },
                                      itemAlias: 'template',
                                      keyPath: 'slug',
                                      empty: [
                                        {
                                          id: 'templates-empty',
                                          type: 'Text',
                                          props: {
                                            text: 'No published templates match the current search and category.',
                                            variant: 'caption',
                                          },
                                        },
                                      ],
                                    },
                                  },
                                  {
                                    id: 'template-swipe-hint',
                                    type: 'View',
                                    props: {
                                      when: {
                                        base: true,
                                        md: false,
                                      },
                                      align: 'center',
                                    },
                                    children: [
                                      {
                                        id: 'template-swipe-hint-text',
                                        type: 'Text',
                                        props: {
                                          emphasis: 'muted',
                                          text: 'Swipe to browse templates',
                                          variant: 'caption',
                                        },
                                      },
                                    ],
                                  },
                                  {
                                    id: 'selected-template-preview',
                                    type: 'Card',
                                    props: {
                                      description:
                                        'Select a template to load its published manifest and referenced assets.',
                                      title: 'Choose a published template',
                                      tone: 'subtle',
                                    },
                                  },
                                ],
                              },
                              {
                                id: 'template-live-preview',
                                type: 'View',
                                props: {
                                  gap: 's',
                                  flex: {
                                    lg: 7,
                                  },
                                  minWidth: 0,
                                },
                                children: [
                                  {
                                    id: 'template-live-preview-heading',
                                    type: 'Heading',
                                    props: {
                                      level: 3,
                                      size: 'h4',
                                      text: 'Live Preview',
                                    },
                                  },
                                  {
                                    id: 'template-live-preview-frame',
                                    type: 'View',
                                    props: {
                                      height: {
                                        base: 420,
                                        lg: 600,
                                      },
                                    },
                                    children: [
                                      {
                                        id: 'template-artifact-preview',
                                        type: 'EmbeddedTargetApplication',
                                        props: {
                                          flex: 1,
                                          minHeight: 0,
                                          preview: true,
                                          resultSlot: 'templatePreview',
                                        },
                                      },
                                    ],
                                  },
                                ],
                              },
                            ],
                          },
                          {
                            id: 'create-project-card',
                            type: 'Card',
                            props: {
                              compact: true,
                              title: 'Create from template',
                              tone: 'outline',
                            },
                            children: [
                              {
                                id: 'create-project-bar',
                                type: 'View',
                                props: {
                                  direction: {
                                    base: 'column',
                                    md: 'row',
                                  },
                                  gap: 'm',
                                  align: {
                                    md: 'center',
                                  },
                                },
                                children: [
                                  {
                                    id: 'create-project-fields',
                                    type: 'View',
                                    props: {
                                      gap: 'xs',
                                      flex: {
                                        md: 1,
                                      },
                                    },
                                    children: [
                                      {
                                        id: 'project-name-label',
                                        type: 'Text',
                                        props: {
                                          text: 'Project name',
                                          variant: 'label',
                                        },
                                      },
                                      {
                                        id: 'project-name',
                                        type: 'TextInput',
                                        props: {
                                          placeholder: 'Project name',
                                          value: '',
                                        },
                                      },
                                      {
                                        id: 'selected-template-name',
                                        type: 'Text',
                                        props: {
                                          text: 'Select a published template.',
                                          variant: 'caption',
                                        },
                                      },
                                    ],
                                  },
                                  {
                                    id: 'create-project',
                                    type: 'Button',
                                    props: {
                                      children: 'Use template',
                                      leadingIcon: {
                                        name: 'play-outline',
                                      },
                                      size: 'l',
                                    },
                                  },
                                ],
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'project-delete-confirmation',
            type: 'Modal',
            props: {
              animationType: 'fade',
              transparent: true,
              visible: false,
            },
            children: [
              {
                id: 'project-delete-confirmation-card',
                type: 'Card',
                props: {
                  description: 'This permanently removes the selected project and its revisions.',
                  title: 'Delete project?',
                },
                children: [
                  {
                    id: 'project-delete-confirmation-name',
                    type: 'Text',
                    props: {
                      text: 'No project is selected for deletion.',
                      variant: 'caption',
                    },
                  },
                  {
                    id: 'project-delete-cancel',
                    type: 'Button',
                    props: {
                      children: 'Cancel',
                      variant: 'outline',
                    },
                  },
                  {
                    id: 'project-delete-confirm',
                    type: 'Button',
                    props: {
                      children: 'Delete project',
                      variant: 'solid',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
    'studio-project': {
      id: 'studio-project',
      name: 'Studio Project',
      title: 'Project',
      description: 'Open Studio project workspace.',
      dataLoaders: [
        {
          capability: 'api.studio-workspace.projects.list',
          result: 'projects',
        },
        {
          capability: 'api.studio-workspace.projects.read',
          input: {
            projectId: {
              capability: 'navigator.route',
              path: 'params.projectId',
            },
          },
          result: 'openProject',
        },
        {
          capability: 'api.studio-workspace.projects.reload',
          input: {
            projectId: {
              capability: 'navigator.route',
              path: 'params.projectId',
            },
          },
          result: 'projectHistory',
        },
      ],
      root: {
        id: 'studio-project-root',
        type: 'Screen',
        props: {
          scroll: false,
          width: 'wide',
        },
        children: [
          {
            id: 'studio-editor-header',
            type: 'View',
            props: {
              align: 'center',
              direction: 'row',
              gap: 'm',
              justify: 'space-between',
              wrap: 'wrap',
            },
            children: [
              {
                id: 'studio-editor-title',
                type: 'View',
                props: {
                  gap: 'xs',
                },
                children: [
                  {
                    id: 'studio-project-context',
                    type: 'StudioProjectContext',
                    props: {
                      chapter: 'Studio',
                    },
                  },
                  {
                    id: 'studio-editor-heading',
                    type: 'Heading',
                    props: {
                      level: 1,
                      size: 'h3',
                      text: 'Inline Editor',
                    },
                  },
                  {
                    id: 'studio-editor-description-frame',
                    type: 'View',
                    props: {
                      when: {
                        base: false,
                        md: true,
                      },
                    },
                    children: [
                      {
                        id: 'studio-editor-description',
                        type: 'Text',
                        props: {
                          text: 'Edit your app directly on the canvas.',
                        },
                      },
                    ],
                  },
                ],
              },
              {
                id: 'studio-editor-actions',
                type: 'View',
                props: {
                  align: 'center',
                  direction: 'row',
                  gap: 's',
                  wrap: 'wrap',
                },
                children: [
                  {
                    id: 'studio-revision-return',
                    type: 'StudioRevisionReturn',
                  },
                  {
                    id: 'workspace-authoring-mode',
                    type: 'StudioAuthoringMode',
                  },
                  {
                    id: 'studio-editor-tools-open',
                    type: 'Button',
                    props: {
                      children: 'Project tools',
                      leadingIcon: {
                        name: 'folder-open-outline',
                      },
                      variant: 'outline',
                      size: 's',
                    },
                  },
                  {
                    id: 'save-project',
                    type: 'Button',
                    props: {
                      children: 'Save and reload',
                    },
                  },
                ],
              },
            ],
          },
          {
            id: 'studio-editor-workspace',
            type: 'View',
            props: {
              flex: 1,
              minHeight: 0,
              minWidth: 0,
            },
            children: [
              {
                id: 'studio-editor-canvas',
                type: 'View',
                props: {
                  accessibilityLabel: 'Editor canvas',
                  flex: 1,
                  minHeight: 0,
                  minWidth: 0,
                  direction: {
                    base: 'column',
                    lg: 'row',
                  },
                  gap: 's',
                  p: {
                    base: 'xs',
                    lg: 's',
                  },
                  borderWidth: 1,
                  borderColor: 'border',
                  radius: 'l',
                },
                children: [
                  {
                    id: 'embedded-target-application',
                    type: 'EmbeddedTargetApplication',
                    props: {
                      flex: 1,
                      minHeight: 0,
                    },
                  },
                  {
                    id: 'embedded-revision-preview',
                    type: 'EmbeddedTargetApplication',
                    props: {
                      flex: 1,
                      minHeight: 0,
                      resultSlot: 'previewRevision',
                    },
                  },
                  {
                    id: 'embedded-revision-comparison',
                    type: 'EmbeddedTargetApplication',
                    props: {
                      flex: 1,
                      minHeight: 0,
                      resultSlot: 'comparisonRevision',
                    },
                  },
                ],
              },
              {
                id: 'studio-editor-tools',
                type: 'StudioProjectTools',
                props: {
                  accessibilityLabel: 'Project tools',
                  open: false,
                },
                children: [
                  {
                    id: 'studio-editor-tools-scroll',
                    type: 'ScrollView',
                    props: {
                      flex: 1,
                      minHeight: 0,
                    },
                    children: [
                      {
                        id: 'studio-editor-tools-content',
                        type: 'View',
                        props: {
                          gap: 'm',
                        },
                        children: [
                          {
                            id: 'studio-editor-tools-close',
                            type: 'Button',
                            props: {
                              children: 'Close',
                              leadingIcon: {
                                name: 'close-outline',
                              },
                              variant: 'ghost',
                              size: 's',
                            },
                          },
                          {
                            id: 'workspace-projects-pane',
                            type: 'Card',
                            props: {
                              compact: true,
                              title: 'Projects',
                            },
                            children: [
                              {
                                id: 'workspace-projects-list',
                                type: 'View',
                                repeat: {
                                  source: {
                                    capability: 'api.studio-workspace.projects.list',
                                    result: 'projects',
                                  },
                                  itemAlias: 'project',
                                  keyPath: 'id',
                                },
                                children: [
                                  {
                                    id: 'workspace-project-open',
                                    type: 'Button',
                                    props: {
                                      children: 'Open project',
                                      size: 's',
                                      variant: 'outline',
                                    },
                                  },
                                ],
                                props: {
                                  gap: 'xs',
                                },
                              },
                            ],
                          },
                          {
                            id: 'project-revision-history',
                            type: 'Card',
                            props: {
                              title: 'Revision history',
                            },
                            children: [
                              {
                                id: 'project-revision-history-description',
                                type: 'Text',
                                props: {
                                  text: 'Saved revisions are immutable. Restoring one creates a new revision.',
                                },
                              },
                              {
                                id: 'project-revisions-list',
                                type: 'View',
                                repeat: {
                                  source: {
                                    capability: 'api.studio-workspace.projects.reload',
                                    path: 'revisions',
                                    result: 'projectHistory',
                                  },
                                  itemAlias: 'revision',
                                  keyPath: 'id',
                                },
                                children: [
                                  {
                                    id: 'project-revision-row',
                                    type: 'View',
                                    props: {
                                      gap: 'xs',
                                    },
                                    children: [
                                      {
                                        id: 'project-revision-label',
                                        type: 'Text',
                                        props: {
                                          text: 'Saved revision',
                                        },
                                      },
                                      {
                                        id: 'project-revision-actions',
                                        type: 'View',
                                        props: {
                                          direction: 'row',
                                          gap: 'xs',
                                          wrap: 'wrap',
                                        },
                                        children: [
                                          {
                                            id: 'project-revision-preview',
                                            type: 'Button',
                                            props: {
                                              children: 'Preview',
                                              size: 's',
                                              variant: 'outline',
                                            },
                                          },
                                          {
                                            id: 'project-revision-compare',
                                            type: 'Button',
                                            props: {
                                              children: 'Compare',
                                              size: 's',
                                              variant: 'outline',
                                            },
                                          },
                                          {
                                            id: 'project-revision-restore',
                                            type: 'Button',
                                            props: {
                                              children: 'Restore',
                                              size: 's',
                                              variant: 'outline',
                                            },
                                          },
                                          {
                                            id: 'project-revision-materialize',
                                            type: 'Button',
                                            props: {
                                              children: 'Materialize',
                                              size: 's',
                                              variant: 'outline',
                                            },
                                          },
                                        ],
                                      },
                                    ],
                                  },
                                ],
                              },
                              {
                                id: 'project-comparison-label',
                                type: 'Text',
                                props: {
                                  text: 'Choose two revisions to compare their canonical previews.',
                                },
                              },
                            ],
                          },
                          {
                            id: 'package-updater',
                            type: 'PackageUpdater',
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
    'studio-build': {
      id: 'studio-build',
      name: 'Studio Build',
      title: 'Build',
      description: 'Build is not configured for this project.',
      root: {
        id: 'studio-build-root',
        type: 'Screen',
        props: {
          scroll: true,
          width: 'wide',
        },
        children: [
          {
            id: 'studio-build-content',
            type: 'View',
            props: {
              gap: 'md',
              p: 'lg',
            },
            children: [
              {
                id: 'studio-build-context',
                type: 'StudioProjectContext',
                props: {
                  chapter: 'Build',
                },
              },
              {
                id: 'studio-build-heading',
                type: 'Heading',
                props: {
                  level: 1,
                  size: 'h1',
                  text: 'Build',
                },
              },
              {
                id: 'studio-build-unavailable',
                type: 'Text',
                props: {
                  text: 'Build is not available because no Build owner capability is connected to this project.',
                },
              },
            ],
          },
        ],
      },
    },
    'studio-release': {
      id: 'studio-release',
      name: 'Studio Release',
      title: 'Release',
      description: 'Release is not configured for this project.',
      root: {
        id: 'studio-release-root',
        type: 'Screen',
        props: {
          scroll: true,
          width: 'wide',
        },
        children: [
          {
            id: 'studio-release-content',
            type: 'View',
            props: {
              gap: 'md',
              p: 'lg',
            },
            children: [
              {
                id: 'studio-release-context',
                type: 'StudioProjectContext',
                props: {
                  chapter: 'Release',
                },
              },
              {
                id: 'studio-release-heading',
                type: 'Heading',
                props: {
                  level: 1,
                  size: 'h1',
                  text: 'Release',
                },
              },
              {
                id: 'studio-release-unavailable',
                type: 'Text',
                props: {
                  text: 'Release is not available because no Release owner capability is connected to this project.',
                },
              },
            ],
          },
        ],
      },
    },
    'studio-operate': {
      id: 'studio-operate',
      name: 'Studio Operate',
      title: 'Operate',
      description: 'Operate is not configured for this project.',
      root: {
        id: 'studio-operate-root',
        type: 'Screen',
        props: {
          scroll: true,
          width: 'wide',
        },
        children: [
          {
            id: 'studio-operate-content',
            type: 'View',
            props: {
              gap: 'md',
              p: 'lg',
            },
            children: [
              {
                id: 'studio-operate-context',
                type: 'StudioProjectContext',
                props: {
                  chapter: 'Operate',
                },
              },
              {
                id: 'studio-operate-heading',
                type: 'Heading',
                props: {
                  level: 1,
                  size: 'h1',
                  text: 'Operate',
                },
              },
              {
                id: 'studio-operate-unavailable',
                type: 'Text',
                props: {
                  text: 'Operate is not available because no Operate owner capability is connected to this project.',
                },
              },
            ],
          },
        ],
      },
    },
    'studio-process-engine': {
      id: 'studio-process-engine',
      name: 'Studio Process Engine',
      title: 'Process Engine',
      description: 'Process Engine is not configured for this project.',
      root: {
        id: 'studio-process-engine-root',
        type: 'Screen',
        props: {
          scroll: true,
          width: 'wide',
        },
        children: [
          {
            id: 'studio-process-engine-content',
            type: 'View',
            props: {
              gap: 'md',
              p: 'lg',
            },
            children: [
              {
                id: 'studio-process-engine-context',
                type: 'StudioProjectContext',
                props: {
                  chapter: 'Process Engine',
                },
              },
              {
                id: 'studio-process-engine-heading',
                type: 'Heading',
                props: {
                  level: 1,
                  size: 'h1',
                  text: 'Process Engine',
                },
              },
              {
                id: 'studio-process-engine-unavailable',
                type: 'Text',
                props: {
                  text: 'Process Engine is not available because no Process Engine owner capability is connected to this project.',
                },
              },
            ],
          },
        ],
      },
    },
  },
  dataBindings: {
    'project-name': {
      componentId: 'project-name',
      props: {
        value: {
          value: {
            kind: 'fallback',
            value: {
              capability: 'state.projectName',
            },
            fallback: {
              kind: 'literal',
              value: '',
            },
          },
        },
      },
      events: {
        changeText: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'projectName',
                },
                value: {
                  capability: 'textInput.changeText',
                  path: 'payload.value',
                },
              },
            },
          },
        ],
      },
    },
    'template-search': {
      componentId: 'template-search',
      props: {
        value: {
          value: {
            kind: 'fallback',
            value: {
              capability: 'state.templateSearch',
            },
            fallback: {
              kind: 'literal',
              value: '',
            },
          },
        },
      },
      events: {
        valueChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'templateSearch',
                },
                value: {
                  capability: 'searchInput.valueChange',
                  path: 'payload.value',
                },
              },
            },
          },
          {
            target: {
              capability: 'api.studio-workspace.templates.list',
              input: {
                query: {
                  capability: 'searchInput.valueChange',
                  path: 'payload.value',
                },
                category: {
                  kind: 'state',
                  path: {
                    kind: 'literal',
                    value: 'templateCategory',
                  },
                },
              },
              result: 'templates',
            },
          },
        ],
      },
    },
    'template-select': {
      componentId: 'template-select',
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'selectedTemplate',
                },
                value: {
                  kind: 'object',
                  fields: {
                    category: {
                      capability: 'context.template',
                      path: 'category',
                    },
                    name: {
                      capability: 'context.template',
                      path: 'name',
                    },
                    slug: {
                      capability: 'context.template',
                      path: 'slug',
                    },
                    categoryLabel: {
                      capability: 'context.template',
                      path: 'categoryLabel',
                    },
                  },
                },
              },
            },
          },
          {
            target: {
              capability: 'api.studio-workspace.templates.inspect',
              input: {
                category: {
                  capability: 'context.template',
                  path: 'category',
                },
                slug: {
                  capability: 'context.template',
                  path: 'slug',
                },
              },
              result: 'templatePreview',
            },
          },
        ],
      },
    },
    'selected-template-name': {
      componentId: 'selected-template-name',
      props: {
        text: {
          value: {
            kind: 'fallback',
            value: {
              capability: 'state.selectedTemplate',
              path: 'name',
            },
            fallback: {
              kind: 'literal',
              value: 'Select a published template.',
            },
          },
        },
      },
    },
    'template-card': {
      componentId: 'template-card',
      props: {
        title: {
          value: {
            capability: 'context.template',
            path: 'name',
          },
        },
        description: {
          value: {
            capability: 'context.template',
            path: 'categoryLabel',
          },
        },
      },
    },
    'selected-template-preview': {
      componentId: 'selected-template-preview',
      props: {
        title: {
          value: {
            kind: 'fallback',
            value: {
              kind: 'string',
              parts: [
                {
                  kind: 'literal',
                  value: 'Selected template: ',
                },
                {
                  capability: 'state.selectedTemplate',
                  path: 'name',
                },
              ],
            },
            fallback: {
              kind: 'literal',
              value: 'Choose a published template',
            },
          },
        },
        description: {
          value: {
            kind: 'fallback',
            value: {
              capability: 'state.selectedTemplate',
              path: 'categoryLabel',
            },
            fallback: {
              kind: 'literal',
              value: 'Select a published template to load its canonical preview.',
            },
          },
        },
      },
    },
    'project-revision': {
      componentId: 'project-revision',
      props: {
        text: {
          value: {
            kind: 'fallback',
            value: {
              kind: 'string',
              parts: [
                {
                  kind: 'literal',
                  value: 'Draft revision: ',
                },
                {
                  capability: 'context.project',
                  path: 'revisionId',
                },
              ],
            },
            fallback: {
              kind: 'literal',
              value: 'No draft revision is currently available.',
            },
          },
        },
      },
    },
    'project-delete-request': {
      componentId: 'project-delete-request',
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectPendingDeletion',
                },
                value: {
                  capability: 'context.project',
                  path: 'id',
                },
              },
            },
          },
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectDeletionDialogOpen',
                },
                value: {
                  kind: 'literal',
                  value: true,
                },
              },
            },
          },
        ],
      },
    },
    'project-delete-confirmation': {
      componentId: 'project-delete-confirmation',
      props: {
        visible: {
          value: {
            kind: 'fallback',
            value: {
              capability: 'state.workspace.projectDeletionDialogOpen',
            },
            fallback: {
              kind: 'literal',
              value: false,
            },
          },
        },
      },
      events: {
        requestClose: [
          {
            target: {
              capability: 'state.delete',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectPendingDeletion',
                },
              },
            },
          },
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectDeletionDialogOpen',
                },
                value: {
                  kind: 'literal',
                  value: false,
                },
              },
            },
          },
        ],
      },
    },
    'project-delete-confirmation-name': {
      componentId: 'project-delete-confirmation-name',
      props: {
        text: {
          value: {
            kind: 'fallback',
            value: {
              kind: 'string',
              parts: [
                {
                  kind: 'literal',
                  value: 'Project: ',
                },
                {
                  capability: 'state.workspace.projectPendingDeletion',
                },
              ],
            },
            fallback: {
              kind: 'literal',
              value: 'No project is selected for deletion.',
            },
          },
        },
      },
    },
    'project-delete-cancel': {
      componentId: 'project-delete-cancel',
      events: {
        press: [
          {
            target: {
              capability: 'state.delete',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectPendingDeletion',
                },
              },
            },
          },
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectDeletionDialogOpen',
                },
                value: {
                  kind: 'literal',
                  value: false,
                },
              },
            },
          },
        ],
      },
    },
    'project-delete-confirm': {
      componentId: 'project-delete-confirm',
      events: {
        press: [
          {
            when: {
              source: {
                capability: 'state.workspace.projectPendingDeletion',
              },
              operator: 'exists',
            },
            target: {
              capability: 'api.studio-workspace.projects.delete',
              input: {
                projectId: {
                  capability: 'state.workspace.projectPendingDeletion',
                },
              },
              result: 'deletedProject',
            },
          },
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.delete',
                result: 'deletedProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'api.studio-workspace.projects.list',
              result: 'projects',
              input: {
                query: {
                  kind: 'state',
                  path: {
                    kind: 'literal',
                    value: 'projectSearch',
                  },
                },
              },
            },
          },
          {
            when: {
              source: {
                capability: 'state.workspace.currentProject',
              },
              operator: 'eq',
              value: {
                capability: 'api.studio-workspace.projects.delete',
                path: 'id',
                result: 'deletedProject',
              },
            },
            target: {
              capability: 'state.delete',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.currentProject',
                },
              },
            },
          },
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.delete',
                result: 'deletedProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'state.delete',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectPendingDeletion',
                },
              },
            },
          },
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.delete',
                result: 'deletedProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectDeletionDialogOpen',
                },
                value: {
                  kind: 'literal',
                  value: false,
                },
              },
            },
          },
        ],
      },
    },
    'create-project': {
      componentId: 'create-project',
      events: {
        press: [
          {
            target: {
              capability: 'api.studio-workspace.projects.create',
              input: {
                body: {
                  kind: 'object',
                  fields: {
                    name: {
                      capability: 'state.projectName',
                    },
                    template: {
                      capability: 'state.selectedTemplate',
                    },
                  },
                },
              },
              result: 'createdProject',
            },
          },
          {
            target: {
              capability: 'api.studio-workspace.projects.list',
              result: 'projects',
              input: {
                query: {
                  kind: 'state',
                  path: {
                    kind: 'literal',
                    value: 'projectSearch',
                  },
                },
              },
            },
          },
          {
            target: {
              capability: 'api.studio-workspace.projects.read',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.create',
                  path: 'id',
                  result: 'createdProject',
                },
              },
              result: 'selectedProject',
            },
          },
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.currentProject',
                },
                value: {
                  capability: 'api.studio-workspace.projects.read',
                  path: 'id',
                  result: 'selectedProject',
                },
              },
            },
          },
          {
            target: {
              capability: 'navigator.navigate',
              input: {
                route: {
                  kind: 'literal',
                  value: 'project-studio',
                },
                params: {
                  kind: 'object',
                  fields: {
                    projectId: {
                      capability: 'api.studio-workspace.projects.read',
                      path: 'id',
                      result: 'selectedProject',
                    },
                  },
                },
              },
            },
          },
        ],
      },
    },
    'project-open': {
      componentId: 'project-open',
      events: {
        press: [
          {
            target: {
              capability: 'api.studio-workspace.projects.read',
              input: {
                projectId: {
                  capability: 'context.project',
                  path: 'id',
                },
              },
              result: 'selectedProject',
            },
          },
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.currentProject',
                },
                value: {
                  capability: 'api.studio-workspace.projects.read',
                  path: 'id',
                  result: 'selectedProject',
                },
              },
            },
          },
          {
            target: {
              capability: 'navigator.navigate',
              input: {
                route: {
                  kind: 'literal',
                  value: 'project-studio',
                },
                params: {
                  kind: 'object',
                  fields: {
                    projectId: {
                      capability: 'api.studio-workspace.projects.read',
                      path: 'id',
                      result: 'selectedProject',
                    },
                  },
                },
              },
            },
          },
        ],
      },
    },
    'save-project': {
      componentId: 'save-project',
      events: {
        press: [
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.read',
                result: 'openProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'api.studio-workspace.projects.save',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.read',
                  path: 'id',
                  result: 'openProject',
                },
                body: {
                  kind: 'object',
                  fields: {
                    expectedRevisionId: {
                      capability: 'api.studio-workspace.projects.read',
                      path: 'manifest.draft.revisionId',
                      result: 'openProject',
                    },
                    manifest: {
                      kind: 'fallback',
                      value: {
                        kind: 'state',
                        path: {
                          kind: 'array',
                          items: [
                            {
                              kind: 'literal',
                              value: 'workspace',
                            },
                            {
                              kind: 'literal',
                              value: 'authoring',
                            },
                            {
                              capability: 'api.studio-workspace.projects.read',
                              path: 'id',
                              result: 'openProject',
                            },
                            {
                              capability: 'api.studio-workspace.projects.read',
                              path: 'manifest.draft.revisionId',
                              result: 'openProject',
                            },
                            {
                              kind: 'literal',
                              value: 'manifest',
                            },
                          ],
                        },
                      },
                      fallback: {
                        capability: 'api.studio-workspace.projects.read',
                        path: 'manifest.draft.manifest',
                        result: 'openProject',
                      },
                    },
                  },
                },
              },
              result: 'savedProject',
            },
          },
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.save',
                result: 'savedProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'api.studio-workspace.projects.reload',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.save',
                  path: 'id',
                  result: 'savedProject',
                },
              },
              result: 'reloadedProject',
            },
          },
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.reload',
                result: 'reloadedProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'api.studio-workspace.projects.read',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.save',
                  path: 'id',
                  result: 'savedProject',
                },
              },
              result: 'openProject',
            },
          },
          {
            target: {
              capability: 'api.studio-workspace.projects.list',
              result: 'projects',
            },
          },
        ],
      },
    },
    'project-revision-label': {
      componentId: 'project-revision-label',
      props: {
        text: {
          value: {
            capability: 'context.revision',
            path: 'id',
          },
        },
      },
    },
    'project-revision-preview': {
      componentId: 'project-revision-preview',
      events: {
        press: [
          {
            target: {
              capability: 'api.studio-workspace.projects.revision',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.read',
                  path: 'id',
                  result: 'openProject',
                },
                revisionId: {
                  capability: 'context.revision',
                  path: 'id',
                },
              },
              result: 'previewRevision',
            },
          },
        ],
      },
    },
    'project-revision-compare': {
      componentId: 'project-revision-compare',
      events: {
        press: [
          {
            target: {
              capability: 'api.studio-workspace.projects.revision',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.read',
                  path: 'id',
                  result: 'openProject',
                },
                revisionId: {
                  capability: 'context.revision',
                  path: 'id',
                },
              },
              result: 'comparisonRevision',
            },
          },
        ],
      },
    },
    'project-revision-restore': {
      componentId: 'project-revision-restore',
      events: {
        press: [
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.read',
                result: 'openProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'api.studio-workspace.projects.restore',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.read',
                  path: 'id',
                  result: 'openProject',
                },
                body: {
                  kind: 'object',
                  fields: {
                    expectedRevisionId: {
                      capability: 'api.studio-workspace.projects.read',
                      path: 'manifest.draft.revisionId',
                      result: 'openProject',
                    },
                    revisionId: {
                      capability: 'context.revision',
                      path: 'id',
                    },
                  },
                },
              },
              result: 'restoredProject',
            },
          },
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.restore',
                result: 'restoredProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'api.studio-workspace.projects.reload',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.restore',
                  path: 'id',
                  result: 'restoredProject',
                },
              },
              result: 'projectHistory',
            },
          },
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.restore',
                result: 'restoredProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'api.studio-workspace.projects.read',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.restore',
                  path: 'id',
                  result: 'restoredProject',
                },
              },
              result: 'openProject',
            },
          },
          {
            when: {
              source: {
                capability: 'api.studio-workspace.projects.restore',
                result: 'restoredProject',
              },
              operator: 'exists',
            },
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectToolsOpen',
                },
                value: {
                  kind: 'literal',
                  value: false,
                },
              },
            },
          },
        ],
      },
    },
    'workspace-project-open': {
      componentId: 'workspace-project-open',
      props: {
        children: {
          value: {
            capability: 'context.project',
            path: 'name',
          },
        },
      },
      events: {
        press: [
          {
            target: {
              capability: 'api.studio-workspace.projects.read',
              input: {
                projectId: {
                  capability: 'context.project',
                  path: 'id',
                },
              },
              result: 'selectedProject',
            },
          },
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.currentProject',
                },
                value: {
                  capability: 'api.studio-workspace.projects.read',
                  path: 'id',
                  result: 'selectedProject',
                },
              },
            },
          },
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectToolsOpen',
                },
                value: {
                  kind: 'literal',
                  value: false,
                },
              },
            },
          },
          {
            target: {
              capability: 'navigator.navigate',
              input: {
                route: {
                  kind: 'literal',
                  value: 'project-studio',
                },
                params: {
                  kind: 'object',
                  fields: {
                    projectId: {
                      capability: 'api.studio-workspace.projects.read',
                      path: 'id',
                      result: 'selectedProject',
                    },
                  },
                },
              },
            },
          },
        ],
      },
    },
    'project-revision-materialize': {
      componentId: 'project-revision-materialize',
      events: {
        press: [
          {
            target: {
              capability: 'api.studio-workspace.projects.materialize',
              input: {
                projectId: {
                  capability: 'api.studio-workspace.projects.read',
                  path: 'id',
                  result: 'openProject',
                },
                revisionId: {
                  capability: 'context.revision',
                  path: 'id',
                },
              },
              result: 'materializedRevision',
            },
          },
        ],
      },
    },
    'workspace-create-project': {
      componentId: 'workspace-create-project',
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspaceView',
                },
                value: {
                  kind: 'literal',
                  value: 'templates',
                },
              },
            },
          },
        ],
      },
    },
    'workspace-open-templates': {
      componentId: 'workspace-open-templates',
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspaceView',
                },
                value: {
                  kind: 'literal',
                  value: 'templates',
                },
              },
            },
          },
        ],
      },
    },
    'choose-template': {
      componentId: 'choose-template',
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspaceView',
                },
                value: {
                  kind: 'literal',
                  value: 'templates',
                },
              },
            },
          },
        ],
      },
    },
    'workspace-tabs': {
      componentId: 'workspace-tabs',
      props: {
        value: {
          value: {
            kind: 'fallback',
            value: {
              capability: 'state.workspaceView',
            },
            fallback: {
              kind: 'literal',
              value: 'projects',
            },
          },
        },
      },
      events: {
        valueChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspaceView',
                },
                value: {
                  capability: 'tabs.valueChange',
                  path: 'payload.value',
                },
              },
            },
          },
        ],
      },
    },
    'project-summary-card': {
      componentId: 'project-summary-card',
      props: {
        title: {
          value: {
            capability: 'context.project',
            path: 'name',
          },
        },
      },
    },
    'template-categories': {
      componentId: 'template-categories',
      props: {
        items: {
          value: {
            kind: 'project',
            source: {
              capability: 'api.studio-workspace.templates.list',
              result: 'templateCategories',
            },
            fields: {
              label: 'categoryLabel',
              value: 'category',
            },
          },
        },
        value: {
          value: {
            kind: 'fallback',
            value: {
              capability: 'state.templateCategory',
            },
            fallback: {
              kind: 'literal',
              value: '',
            },
          },
        },
      },
      events: {
        valueChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'templateCategory',
                },
                value: {
                  capability: 'chipGroup.valueChange',
                  path: 'payload.value',
                },
              },
            },
          },
          {
            target: {
              capability: 'api.studio-workspace.templates.list',
              input: {
                query: {
                  kind: 'state',
                  path: {
                    kind: 'literal',
                    value: 'templateSearch',
                  },
                },
                category: {
                  kind: 'state',
                  path: {
                    kind: 'literal',
                    value: 'templateCategory',
                  },
                },
              },
              result: 'templates',
            },
          },
        ],
      },
    },
    'template-category-all': {
      componentId: 'template-category-all',
      props: {
        selected: {
          value: {
            kind: 'lookup',
            source: {
              kind: 'fallback',
              value: {
                capability: 'state.templateCategory',
              },
              fallback: {
                kind: 'literal',
                value: '',
              },
            },
            cases: [
              {
                key: '',
                value: {
                  kind: 'literal',
                  value: true,
                },
              },
            ],
            fallback: {
              kind: 'literal',
              value: false,
            },
          },
        },
      },
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'templateCategory',
                },
                value: {
                  kind: 'literal',
                  value: '',
                },
              },
            },
          },
          {
            target: {
              capability: 'api.studio-workspace.templates.list',
              input: {
                query: {
                  kind: 'state',
                  path: {
                    kind: 'literal',
                    value: 'templateSearch',
                  },
                },
              },
              result: 'templates',
            },
          },
        ],
      },
    },
    'project-search': {
      componentId: 'project-search',
      props: {
        value: {
          value: {
            kind: 'fallback',
            value: {
              capability: 'state.projectSearch',
            },
            fallback: {
              kind: 'literal',
              value: '',
            },
          },
        },
      },
      events: {
        valueChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'projectSearch',
                },
                value: {
                  capability: 'searchInput.valueChange',
                  path: 'payload.value',
                },
              },
            },
          },
          {
            target: {
              capability: 'api.studio-workspace.projects.list',
              input: {
                query: {
                  capability: 'searchInput.valueChange',
                  path: 'payload.value',
                },
              },
              result: 'projects',
            },
          },
        ],
      },
    },
    'projects-empty': {
      componentId: 'projects-empty',
      props: {
        text: {
          value: {
            kind: 'lookup',
            source: {
              kind: 'fallback',
              value: {
                capability: 'state.projectSearch',
              },
              fallback: {
                kind: 'literal',
                value: '',
              },
            },
            cases: [
              {
                key: '',
                value: {
                  kind: 'literal',
                  value: 'No projects yet. Choose a template to create your first one.',
                },
              },
            ],
            fallback: {
              kind: 'literal',
              value: 'No projects match your search.',
            },
          },
        },
      },
    },
    'studio-editor-tools-open': {
      componentId: 'studio-editor-tools-open',
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectToolsOpen',
                },
                value: {
                  kind: 'literal',
                  value: true,
                },
              },
            },
          },
        ],
      },
    },
    'studio-editor-tools-close': {
      componentId: 'studio-editor-tools-close',
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: {
                  kind: 'literal',
                  value: 'workspace.projectToolsOpen',
                },
                value: {
                  kind: 'literal',
                  value: false,
                },
              },
            },
          },
        ],
      },
    },
    'studio-editor-tools': {
      componentId: 'studio-editor-tools',
      props: {
        open: {
          value: {
            kind: 'fallback',
            value: {
              capability: 'state.workspace.projectToolsOpen',
            },
            fallback: {
              kind: 'literal',
              value: false,
            },
          },
        },
      },
    },
  },
  settings: {
    localization: {
      defaultLocale: 'en',
      locales: ['en'],
    },
  },
};

export default manifest;
