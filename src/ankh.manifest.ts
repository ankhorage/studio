import type { AppManifest } from '@ankhorage/contracts';

/** Generated from ankh.config.json. Do not edit manually. */
const manifest: AppManifest = {
  metadata: {
    name: 'Ankhorage Studio',
    slug: 'ankhorage-studio',
    version: '1.0.0',
    category: 'developer_tools',
    themeId: 'studio-default',
  },
  themes: {
    'studio-default': {
      id: 'studio-default',
      name: 'Studio Default',
      light: {
        primaryColor: '#7B4B94',
        harmony: 'analogous',
      },
      dark: {
        primaryColor: '#C4A7E7',
        harmony: 'analogous',
      },
    },
  },
  activeThemeId: 'studio-default',
  activeThemeMode: 'light',
  state: {
    provider: 'legend',
    persistence: false,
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
                intent: 'read',
                method: 'GET',
                path: '/templates',
                response: {
                  status: 200,
                  schema: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['category', 'name', 'selector', 'slug'],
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
            },
          },
        },
        handlers: {
          'templates.list': {
            operationId: 'templates.list',
            capability: 'templates.list',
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
          'projects.reload': {
            operationId: 'projects.reload',
            capability: 'projects.reload',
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
        name: 'project',
        path: '/projects/[projectId]',
        expoRouterPath: 'projects/[projectId]',
        screenId: 'studio-project',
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
          result: 'templates',
        },
        {
          capability: 'api.studio-workspace.projects.list',
          result: 'projects',
        },
      ],
      root: {
        id: 'studio-workspace-root',
        type: 'Screen',
        props: {
          width: 'wide',
          scroll: false,
        },
        children: [
          {
            id: 'studio-workspace-master-detail',
            type: 'MasterDetail',
            props: {
              activePane: 'master',
              desktopMode: 'split',
              masterWidth: 30,
              detailScroll: false,
            },
            children: [
              {
                id: 'studio-projects-pane',
                type: 'View',
                props: {
                  p: 'md',
                  gap: 'md',
                },
                children: [
                  {
                    id: 'studio-heading',
                    type: 'Heading',
                    props: {
                      text: 'Ankhorage Studio',
                      level: 1,
                      size: 'h1',
                    },
                  },
                  {
                    id: 'studio-description',
                    type: 'Text',
                    props: {
                      text: 'Create and open projects from the published Templates catalog.',
                      variant: 'lead',
                    },
                  },
                  {
                    id: 'create-project-card',
                    type: 'Card',
                    props: {
                      title: 'New project',
                    },
                    children: [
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
                      {
                        id: 'create-project',
                        type: 'Button',
                        props: {
                          children: 'Create project',
                        },
                      },
                    ],
                  },
                  {
                    id: 'templates-card',
                    type: 'Card',
                    props: {
                      title: 'Published templates',
                    },
                    children: [
                      {
                        id: 'templates-list',
                        type: 'View',
                        repeat: {
                          source: {
                            capability: 'api.studio-workspace.templates.list',
                            result: 'templates',
                          },
                          itemAlias: 'template',
                          keyPath: 'slug',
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
                  },
                  {
                    id: 'projects-card',
                    type: 'Card',
                    props: {
                      title: 'Projects',
                    },
                    children: [
                      {
                        id: 'projects-list',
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
                            id: 'project-open',
                            type: 'Button',
                            props: {
                              children: 'Open project',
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
                id: 'studio-empty-detail',
                type: 'View',
                props: {
                  p: 'lg',
                  gap: 'md',
                },
                children: [
                  {
                    id: 'studio-empty-heading',
                    type: 'Heading',
                    props: {
                      text: 'Open a project',
                      level: 2,
                      size: 'h2',
                    },
                  },
                  {
                    id: 'studio-empty-description',
                    type: 'Text',
                    props: {
                      text: 'Choose a project to open its application workspace.',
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
      ],
      root: {
        id: 'studio-project-root',
        type: 'Screen',
        props: {
          width: 'wide',
          scroll: false,
        },
        children: [
          {
            id: 'studio-project-master-detail',
            type: 'MasterDetail',
            props: {
              activePane: 'detail',
              desktopMode: 'split',
              masterWidth: 30,
              detailScroll: false,
            },
            children: [
              {
                id: 'workspace-projects-pane',
                type: 'View',
                props: {
                  p: 'md',
                  gap: 'md',
                },
                children: [
                  {
                    id: 'workspace-projects-heading',
                    type: 'Heading',
                    props: {
                      text: 'Projects',
                      level: 2,
                      size: 'h2',
                    },
                  },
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
                          variant: 'outline',
                        },
                      },
                    ],
                  },
                ],
              },
              {
                id: 'workspace-application-pane',
                type: 'View',
                props: {
                  flex: 1,
                  minHeight: 0,
                  p: 'sm',
                  gap: 'sm',
                },
                children: [
                  {
                    id: 'workspace-back',
                    type: 'Button',
                    props: {
                      children: 'Back',
                      variant: 'outline',
                    },
                  },
                  {
                    id: 'save-project',
                    type: 'Button',
                    props: {
                      children: 'Save and reload',
                      variant: 'outline',
                    },
                  },
                  {
                    id: 'workspace-authoring-mode',
                    type: 'ButtonGroup',
                    props: {
                      gap: 'sm',
                    },
                    children: [
                      {
                        id: 'workspace-edit-mode',
                        type: 'Button',
                        props: {
                          children: 'Edit',
                          variant: 'outline',
                        },
                      },
                      {
                        id: 'workspace-preview-mode',
                        type: 'Button',
                        props: {
                          children: 'Preview',
                          variant: 'outline',
                        },
                      },
                    ],
                  },
                  {
                    id: 'embedded-target-application',
                    type: 'EmbeddedTargetApplication',
                    props: {
                      flex: 1,
                      minHeight: 0,
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
    'studio-properties-inspector': {
      id: 'studio-properties-inspector',
      name: 'Studio Properties Inspector',
      title: 'Properties',
      description: 'Edit literal properties of the selected project manifest node.',
      root: {
        id: 'embedded-target-properties-inspector',
        type: 'View',
        props: {
          gap: 'sm',
          p: 'sm',
        },
        children: [
          {
            id: 'embedded-target-properties-title',
            type: 'Heading',
            props: {
              level: 2,
              size: 'h3',
              text: 'Properties',
            },
          },
          {
            id: 'embedded-target-properties-selection',
            type: 'Text',
            props: {
              text: 'Select a component to edit its properties.',
            },
          },
          {
            id: 'embedded-target-properties-diagnostics',
            type: 'View',
            props: {
              gap: 'xs',
            },
            repeat: {
              source: {
                capability: 'context.propertiesInspector',
                path: 'diagnostics',
              },
              itemAlias: 'diagnostic',
            },
            children: [
              {
                id: 'embedded-target-properties-diagnostic',
                type: 'Text',
                props: {
                  variant: 'caption',
                  text: '',
                },
              },
            ],
          },
          {
            id: 'embedded-target-properties-list',
            type: 'View',
            props: {
              gap: 'sm',
            },
            repeat: {
              source: {
                capability: 'context.propertiesInspector',
                path: 'properties',
              },
              itemAlias: 'property',
              keyPath: 'name',
            },
            children: [
              {
                id: 'embedded-target-property-label',
                type: 'Text',
                props: {
                  text: 'Property',
                },
              },
              {
                id: 'embedded-target-property-input',
                type: 'TextInput',
                props: {
                  value: '',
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
    'template-select': {
      componentId: 'template-select',
      props: {
        children: {
          value: {
            capability: 'context.template',
            path: 'name',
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
                  },
                },
              },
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
            },
          },
          {
            target: {
              capability: 'navigator.navigate',
              input: {
                route: {
                  kind: 'literal',
                  value: 'project',
                },
                params: {
                  kind: 'object',
                  fields: {
                    projectId: {
                      capability: 'api.studio-workspace.projects.create',
                      result: 'createdProject',
                      path: 'id',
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
              capability: 'navigator.navigate',
              input: {
                route: {
                  kind: 'literal',
                  value: 'project',
                },
                params: {
                  kind: 'object',
                  fields: {
                    projectId: {
                      capability: 'context.project',
                      path: 'id',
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
                  result: 'openProject',
                  path: 'id',
                },
                body: {
                  kind: 'object',
                  fields: {
                    expectedRevisionId: {
                      capability: 'api.studio-workspace.projects.read',
                      result: 'openProject',
                      path: 'manifest.draft.revisionId',
                    },
                    manifest: {
                      capability: 'api.studio-workspace.projects.read',
                      result: 'openProject',
                      path: 'manifest.draft.manifest',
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
                  result: 'savedProject',
                  path: 'id',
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
                  result: 'savedProject',
                  path: 'id',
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
              capability: 'navigator.navigate',
              input: {
                route: {
                  kind: 'literal',
                  value: 'project',
                },
                params: {
                  kind: 'object',
                  fields: {
                    projectId: {
                      capability: 'context.project',
                      path: 'id',
                    },
                  },
                },
              },
            },
          },
        ],
      },
    },
    'workspace-back': {
      componentId: 'workspace-back',
      events: {
        press: [
          {
            target: {
              capability: 'navigator.navigate',
              input: {
                route: {
                  kind: 'literal',
                  value: 'index',
                },
              },
            },
          },
        ],
      },
    },
    'workspace-edit-mode': {
      componentId: 'workspace-edit-mode',
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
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
                      result: 'openProject',
                      path: 'id',
                    },
                    {
                      kind: 'literal',
                      value: 'mode',
                    },
                  ],
                },
                value: {
                  kind: 'literal',
                  value: 'edit',
                },
              },
            },
          },
        ],
      },
    },
    'workspace-preview-mode': {
      componentId: 'workspace-preview-mode',
      events: {
        press: [
          {
            target: {
              capability: 'state.set',
              input: {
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
                      result: 'openProject',
                      path: 'id',
                    },
                    {
                      kind: 'literal',
                      value: 'mode',
                    },
                  ],
                },
                value: {
                  kind: 'literal',
                  value: 'preview',
                },
              },
            },
          },
        ],
      },
    },
    'embedded-target-properties-selection': {
      componentId: 'embedded-target-properties-selection',
      props: {
        text: {
          value: {
            capability: 'context.propertiesInspector',
            path: 'title',
          },
        },
      },
    },
    'embedded-target-property-label': {
      componentId: 'embedded-target-property-label',
      props: {
        text: {
          value: {
            capability: 'context.property',
            path: 'label',
          },
        },
      },
    },
    'embedded-target-properties-diagnostic': {
      componentId: 'embedded-target-properties-diagnostic',
      props: {
        text: {
          value: {
            capability: 'context.diagnostic',
          },
        },
      },
    },
    'embedded-target-property-input': {
      componentId: 'embedded-target-property-input',
      props: {
        disabled: {
          value: {
            capability: 'context.property',
            path: 'disabled',
          },
        },
        value: {
          value: {
            capability: 'context.property',
            path: 'value',
          },
        },
      },
      events: {
        changeText: [
          {
            target: {
              capability: 'studio.authoring.updateProperty',
              input: {
                nodeId: {
                  capability: 'context.propertiesInspector',
                  path: 'nodeId',
                },
                screenId: {
                  capability: 'context.propertiesInspector',
                  path: 'screenId',
                },
                property: {
                  capability: 'context.property',
                  path: 'name',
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
  },
  settings: {
    localization: {
      defaultLocale: 'en',
      locales: ['en'],
    },
  },
};

export default manifest;
