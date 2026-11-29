/** Generated application manifest source for the root Studio workspace. */
const manifest = {
  activeThemeId: 'studio-default',
  activeThemeMode: 'dark',
  infra: { apis: {}, modules: [] },
  metadata: {
    category: 'developer_tools',
    name: 'Ankhorage Studio',
    slug: 'ankhorage-studio',
    themeId: 'studio-default',
    version: '1.0.0',
  },
  navigator: {
    initialRouteName: 'index',
    routes: [{ name: 'index', path: '/', screenId: 'studio-workspace' }],
    type: 'stack',
  },
  screens: {
    'studio-workspace': {
      description: 'Projects and templates workspace.',
      id: 'studio-workspace',
      name: 'Studio Workspace',
      root: {
        children: [
          {
            id: 'studio-heading',
            props: { level: 1, size: 'h1', text: 'Ankhorage Studio' },
            type: 'Heading',
          },
          {
            id: 'studio-description',
            props: {
              text: 'Create and open projects from the published Templates catalog.',
              variant: 'lead',
            },
            type: 'Text',
          },
        ],
        id: 'studio-workspace-root',
        props: { scroll: true, width: 'default' },
        type: 'Screen',
      },
      title: 'Studio',
    },
  },
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
  themes: {
    'studio-default': {
      dark: { harmony: 'analogous', primaryColor: '#60A5FA' },
      id: 'studio-default',
      light: { harmony: 'analogous', primaryColor: '#2563EB' },
      name: 'Studio Default',
    },
  },
} as const;

export default manifest;
