create table public.projects (
  id text primary key,
  "tenantId" text not null,
  incarnation uuid not null,
  version integer not null check (version >= 1),
  project jsonb not null
);

alter table public.projects enable row level security;

revoke all on table public.projects from anon, authenticated;
