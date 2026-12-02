-- Shiplog schema
--
-- Tenancy model: every row belongs to a workspace. A user can see or change a
-- row only if they are a member of that row's workspace. Row Level Security
-- enforces this in the database, so a bug in the app code cannot leak one
-- team's releases to another team.
--
-- Public changelog pages never read the tables directly. They call
-- public_changelog(slug), which returns published releases only.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  slug        text not null unique
              check (slug ~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$'),
  created_by  uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         text not null default 'member' check (role in ('owner', 'member')),
  created_at   timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index workspace_members_user_idx on public.workspace_members (user_id);

create table public.repos (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  full_name    text not null
               check (full_name ~ '^[A-Za-z0-9_.-]{1,100}/[A-Za-z0-9_.-]{1,100}$'),
  created_at   timestamptz not null default now(),
  unique (workspace_id, full_name)
);

create table public.releases (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  repo_id      uuid references public.repos (id) on delete set null,
  version      text check (char_length(version) <= 40),
  title        text not null check (char_length(title) between 1 and 140),
  body         text not null default '' check (char_length(body) <= 20000),
  source_prs   jsonb not null default '[]'::jsonb,
  status       text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_by   uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- A release is published exactly when it has a publish date.
  check ((status = 'published') = (published_at is not null))
);

create index releases_workspace_idx on public.releases (workspace_id, created_at desc);

-- One row per AI generation, used for the per-user daily limit.
create table public.generation_log (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index generation_log_user_idx on public.generation_log (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------
-- SECURITY DEFINER lets the policies check membership without the membership
-- table's own policy calling itself (which would recurse). search_path is
-- pinned to '' so nobody can shadow these names with their own objects.

create function public.is_member(ws uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create function public.is_owner(ws uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

revoke execute on function public.is_member(uuid) from public, anon;
revoke execute on function public.is_owner(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated;
grant execute on function public.is_owner(uuid) to authenticated;

-- Creating a workspace and its first (owner) membership must happen together,
-- so it goes through this function instead of two client inserts.
create function public.create_workspace(ws_name text, ws_slug text)
returns public.workspaces
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  ws  public.workspaces;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  insert into public.workspaces (name, slug, created_by)
  values (ws_name, lower(ws_slug), uid)
  returning * into ws;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (ws.id, uid, 'owner');

  return ws;
end;
$$;

revoke execute on function public.create_workspace(text, text) from public, anon;
grant execute on function public.create_workspace(text, text) to authenticated;

-- Read-only view of a team's public changelog. Returns nothing for drafts.
create function public.public_changelog(ws_slug text)
returns table (
  workspace_name text,
  release_id     uuid,
  version        text,
  title          text,
  body           text,
  published_at   timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select w.name, r.id, r.version, r.title, r.body, r.published_at
  from public.workspaces w
  join public.releases r on r.workspace_id = w.id
  where w.slug = lower(ws_slug) and r.status = 'published'
  order by r.published_at desc
  limit 100;
$$;

grant execute on function public.public_changelog(text) to anon, authenticated;

-- Keep updated_at honest.
create function public.touch_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger releases_touch before update on public.releases
for each row execute function public.touch_updated_at();

-- A release can't be moved to another workspace after it's created.
create function public.forbid_workspace_change()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.workspace_id <> old.workspace_id then
    raise exception 'workspace_id cannot change' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger releases_pin_workspace before update on public.releases
for each row execute function public.forbid_workspace_change();

create trigger repos_pin_workspace before update on public.repos
for each row execute function public.forbid_workspace_change();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.repos             enable row level security;
alter table public.releases          enable row level security;
alter table public.generation_log    enable row level security;

-- Grant table access explicitly, so the app works whether or not the Supabase
-- project grants API access to new tables automatically. RLS still decides which rows.
grant select, update, delete on public.workspaces to authenticated;
grant select, delete on public.workspace_members to authenticated;
grant select, insert, delete on public.repos to authenticated;
grant select, insert, update, delete on public.releases to authenticated;
grant select, insert on public.generation_log to authenticated;

-- The anonymous role reads nothing directly; public pages use public_changelog().
revoke all on public.workspaces, public.workspace_members, public.repos,
  public.releases, public.generation_log from anon;

-- workspaces: members read, owners rename. Creation goes through create_workspace().
create policy "members read their workspaces" on public.workspaces
  for select to authenticated using (public.is_member(id));

create policy "owners update their workspace" on public.workspaces
  for update to authenticated
  using (public.is_owner(id)) with check (public.is_owner(id));

create policy "owners delete their workspace" on public.workspaces
  for delete to authenticated using (public.is_owner(id));

-- workspace_members: members see who else is in the team; owners remove members.
create policy "members read the member list" on public.workspace_members
  for select to authenticated using (public.is_member(workspace_id));

create policy "owners remove members" on public.workspace_members
  for delete to authenticated
  using (public.is_owner(workspace_id) and user_id <> (select auth.uid()));

-- repos: any member can connect or remove a repo.
create policy "members read repos" on public.repos
  for select to authenticated using (public.is_member(workspace_id));

create policy "members add repos" on public.repos
  for insert to authenticated with check (public.is_member(workspace_id));

create policy "members remove repos" on public.repos
  for delete to authenticated using (public.is_member(workspace_id));

-- releases: full access for members, nothing for anyone else.
create policy "members read releases" on public.releases
  for select to authenticated using (public.is_member(workspace_id));

create policy "members create releases" on public.releases
  for insert to authenticated with check (
    public.is_member(workspace_id)
    and (
      repo_id is null
      or exists (
        select 1 from public.repos r
        where r.id = repo_id and r.workspace_id = releases.workspace_id
      )
    )
  );

create policy "members edit releases" on public.releases
  for update to authenticated
  using (public.is_member(workspace_id))
  with check (
    public.is_member(workspace_id)
    and (
      repo_id is null
      or exists (
        select 1 from public.repos r
        where r.id = repo_id and r.workspace_id = releases.workspace_id
      )
    )
  );

create policy "members delete releases" on public.releases
  for delete to authenticated using (public.is_member(workspace_id));

-- generation_log: each user writes and reads only their own rows. No updates or deletes,
-- so nobody can reset their own daily limit.
create policy "users log their own generations" on public.generation_log
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "users read their own generations" on public.generation_log
  for select to authenticated using (user_id = (select auth.uid()));
