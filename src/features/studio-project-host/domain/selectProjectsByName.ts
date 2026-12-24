/*** Keep the projects whose name contains a non-blank query, ignoring letter case. */
export function selectProjectsByName<T extends Readonly<{ name: string }>>(
  projects: readonly T[],
  query: string | readonly string[] | undefined,
): readonly T[] {
  const needle = typeof query === 'string' ? query.trim().toLowerCase() : '';
  return needle.length === 0
    ? projects
    : projects.filter((project) => project.name.toLowerCase().includes(needle));
}
