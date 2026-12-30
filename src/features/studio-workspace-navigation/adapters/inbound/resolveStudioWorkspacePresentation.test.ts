import { describe, expect, test } from 'bun:test';

import { resolveStudioWorkspacePresentation } from './resolveStudioWorkspacePresentation';

const theme = {
  semantics: {
    brand: { onSurfaceText: 'brand-text' },
    neutral: { bg: 'canvas', divider: 'divider', text: 'text', textMuted: 'muted' },
  },
  swatches: {
    neutral: { '50': 'neutral-50' },
    primary: {
      '200': 'plum-200',
      '700': 'plum-700',
      '800': 'plum-800',
      '900': 'plum-900',
      '950': 'plum-950',
    },
  },
};

describe('resolveStudioWorkspacePresentation', () => {
  test('keeps icon sidebar and root-level compact bottom navigation', () => {
    const presentation = resolveStudioWorkspacePresentation({ mode: 'light', theme });

    expect(presentation.compactNavigation).toBe('root-bottom');
    expect(presentation.showSidebarIcons).toBe(true);
    expect(presentation.background).toBe('canvas');
    expect(presentation.topBar?.foreground).toBe('text');
    expect(presentation.bottomNavigation?.activeForeground).toBe('brand-text');
  });

  test('takes the plum sidebar from the theme scale of the active mode', () => {
    const light = resolveStudioWorkspacePresentation({ mode: 'light', theme }).sidebar;
    const dark = resolveStudioWorkspacePresentation({ mode: 'dark', theme }).sidebar;

    expect([light?.background, light?.activeBackground]).toEqual(['plum-800', 'plum-700']);
    expect([dark?.background, dark?.activeBackground]).toEqual(['plum-950', 'plum-900']);
  });
});
