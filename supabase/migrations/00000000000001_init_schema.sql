-- Valko Flow — esquema inicial
-- Enums

create type task_status as enum ('new', 'in_progress', 'blocked', 'completed', 'discarded');
create type task_priority as enum ('low', 'medium', 'high', 'urgent');
create type task_criticality as enum ('low', 'medium', 'high', 'critical');

-- Tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text,
  status task_status not null default 'new',
  priority task_priority not null default 'medium',
  criticality task_criticality not null default 'medium',
  assignee_id uuid references public.profiles (id) on delete set null,
  author_id uuid references public.profiles (id) on delete set null,
  start_date date,
  due_date date,
  commitment_date date,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.task_links (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  url text not null,
  label text,
  created_at timestamptz not null default now()
);

create table public.task_history (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  changed_by uuid references public.profiles (id) on delete set null,
  field_changed text not null,
  old_value text,
  new_value text,
  changed_at timestamptz not null default now()
);

-- Indexes

create index tasks_project_id_idx on public.tasks (project_id);
create index tasks_status_idx on public.tasks (status);
create index tasks_assignee_id_idx on public.tasks (assignee_id);
create index task_links_task_id_idx on public.task_links (task_id);
create index task_history_task_id_idx on public.task_history (task_id);

-- Auto-create profile on signup

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.email,
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at helper

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Task history logging

create function public.log_task_creation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.task_history (task_id, changed_by, field_changed, old_value, new_value)
  values (new.id, new.author_id, 'created', null, new.title);
  return new;
end;
$$;

create trigger tasks_log_creation
  after insert on public.tasks
  for each row execute function public.log_task_creation();

create function public.log_task_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
begin
  if new.status is distinct from old.status then
    insert into public.task_history (task_id, changed_by, field_changed, old_value, new_value)
    values (new.id, actor, 'status', old.status::text, new.status::text);
  end if;

  if new.priority is distinct from old.priority then
    insert into public.task_history (task_id, changed_by, field_changed, old_value, new_value)
    values (new.id, actor, 'priority', old.priority::text, new.priority::text);
  end if;

  if new.criticality is distinct from old.criticality then
    insert into public.task_history (task_id, changed_by, field_changed, old_value, new_value)
    values (new.id, actor, 'criticality', old.criticality::text, new.criticality::text);
  end if;

  if new.assignee_id is distinct from old.assignee_id then
    insert into public.task_history (task_id, changed_by, field_changed, old_value, new_value)
    values (new.id, actor, 'assignee', old.assignee_id::text, new.assignee_id::text);
  end if;

  if new.title is distinct from old.title then
    insert into public.task_history (task_id, changed_by, field_changed, old_value, new_value)
    values (new.id, actor, 'title', old.title, new.title);
  end if;

  if new.start_date is distinct from old.start_date then
    insert into public.task_history (task_id, changed_by, field_changed, old_value, new_value)
    values (new.id, actor, 'start_date', old.start_date::text, new.start_date::text);
  end if;

  if new.due_date is distinct from old.due_date then
    insert into public.task_history (task_id, changed_by, field_changed, old_value, new_value)
    values (new.id, actor, 'due_date', old.due_date::text, new.due_date::text);
  end if;

  if new.commitment_date is distinct from old.commitment_date then
    insert into public.task_history (task_id, changed_by, field_changed, old_value, new_value)
    values (new.id, actor, 'commitment_date', old.commitment_date::text, new.commitment_date::text);
  end if;

  return new;
end;
$$;

create trigger tasks_log_changes
  after update on public.tasks
  for each row execute function public.log_task_changes();

-- Row Level Security
-- v1: cualquier usuario autenticado puede leer y escribir (sin roles granulares todavia).

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.task_links enable row level security;
alter table public.task_history enable row level security;

create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);

create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id);

create policy "projects_all_authenticated" on public.projects
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "tasks_all_authenticated" on public.tasks
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "task_links_all_authenticated" on public.task_links
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "task_history_select_authenticated" on public.task_history
  for select to authenticated using (auth.uid() is not null);
