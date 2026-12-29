import type { WorkspaceNavigatorProps } from '@ankhorage/navigator/workspace';

type StudioWorkspaceTheme = Readonly<{
  mode: 'dark' | 'light';
  theme: Readonly<{
    semantics: Readonly<{
      brand: Readonly<{ onSurfaceText: string }>;
      neutral: Readonly<{ bg: string; divider: string; text: string; textMuted: string }>;
    }>;
    swatches: Readonly<{
      neutral: Readonly<Record<'50', string>>;
      primary: Readonly<Record<'200' | '700' | '800' | '900' | '950', string>>;
    }>;
  }>;
}>;

/*** Project the resolved Studio theme onto Navigator's light or dark workspace chrome. */
export function resolveStudioWorkspacePresentation({
  compact = false,
  mode,
  theme,
}: StudioWorkspaceTheme & { readonly compact?: boolean }): NonNullable<
  WorkspaceNavigatorProps['presentation']
> {
  const { brand, neutral } = theme.semantics;
  const plum = theme.swatches.primary;
  const onPlum = theme.swatches.neutral['50'];
  // The dark scale is lighter at every step, so its plum surfaces sit at the far end of the scale.
  const panel = mode === 'dark' ? plum['950'] : plum['800'];
  const panelSelection = mode === 'dark' ? plum['900'] : plum['700'];
  return {
    background: neutral.bg,
    bottomNavigation: {
      activeBackground: neutral.bg,
      activeForeground: brand.onSurfaceText,
      background: neutral.bg,
      divider: neutral.divider,
      foreground: neutral.textMuted,
    },
    compactNavigation: 'root-bottom',
    showSidebarIcons: true,
    sidebar: {
      activeBackground: panelSelection,
      activeForeground: onPlum,
      background: panel,
      divider: panelSelection,
      foreground: onPlum,
      mutedForeground: plum['200'],
    },
    // The compact header carries the brand, so it shares the sidebar's plum surface.
    topBar: compact
      ? {
          background: panel,
          divider: panelSelection,
          foreground: onPlum,
          mutedForeground: plum['200'],
        }
      : {
          background: neutral.bg,
          divider: neutral.divider,
          foreground: neutral.text,
          mutedForeground: neutral.textMuted,
        },
  };
}
