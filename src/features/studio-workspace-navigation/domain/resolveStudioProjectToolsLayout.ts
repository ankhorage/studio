/*** Choose a contextual project-tools surface only when the desktop window can keep it wide. */
export function resolveStudioProjectToolsLayout(width: number): 'contextual' | 'sheet' | 'side' {
  if (width < 768) return 'sheet';
  return width >= 1024 ? 'contextual' : 'side';
}
