-- Extend the existing technical role only for the published Projects repository operations.
grant delete on table public.projects to ankh_projects_enforcer;

alter policy "projects select authorized operation" on public.projects
  using (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (
      (
        (select auth.jwt() -> 'ankh_authz' ->> 'action') = 'projects.list'
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'tenant'
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = "tenantId"
      )
      or (
        (select auth.jwt() -> 'ankh_authz' ->> 'action') in (
          'projects.create',
          'projects.delete',
          'projects.materialize',
          'projects.read',
          'projects.reload',
          'projects.restore',
          'projects.revision',
          'projects.save'
        )
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
      )
    )
  );

alter policy "projects update authorized operation" on public.projects
  using (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (select auth.jwt() -> 'ankh_authz' ->> 'action') in ('projects.save', 'projects.restore')
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
  )
  with check (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (select auth.jwt() -> 'ankh_authz' ->> 'action') in ('projects.save', 'projects.restore')
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
  );

create policy "projects delete authorized operation" on public.projects
  for delete
  to ankh_projects_enforcer
  using (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (select auth.jwt() -> 'ankh_authz' ->> 'action') = 'projects.delete'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
  );
