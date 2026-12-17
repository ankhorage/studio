create role ankh_projects_enforcer
  nologin
  noinherit
  nosuperuser
  nocreatedb
  nocreaterole
  noreplication
  nobypassrls;

grant ankh_projects_enforcer to authenticator;

revoke all on table public.projects from public, anon, authenticated;
grant usage on schema public to ankh_projects_enforcer;
grant select, insert, update (version, project) on table public.projects to ankh_projects_enforcer;

create policy "projects select authorized operation" on public.projects
  for select
  to ankh_projects_enforcer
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
          'projects.read',
          'projects.reload',
          'projects.save'
        )
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
        and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
      )
    )
  );

create policy "projects insert authorized operation" on public.projects
  for insert
  to ankh_projects_enforcer
  with check (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (select auth.jwt() -> 'ankh_authz' ->> 'action') = 'projects.create'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'tenant'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = "tenantId"
  );

create policy "projects update authorized operation" on public.projects
  for update
  to ankh_projects_enforcer
  using (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (select auth.jwt() -> 'ankh_authz' ->> 'action') = 'projects.save'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
  )
  with check (
    (select auth.jwt() -> 'ankh_authz' ->> 'effect') = 'allow'
    and (select auth.jwt() -> 'ankh_authz' ->> 'action') = 'projects.save'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'kind') = 'project'
    and (select auth.jwt() -> 'ankh_authz' -> 'resource' ->> 'id') = id
  );
