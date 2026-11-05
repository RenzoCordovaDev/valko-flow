-- Membresía real de proyecto (en vez del proxy "responsables de tareas") y
-- etiquetas de estado personalizables por proyecto.

create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'owner',
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create index project_members_user_id_idx on public.project_members (user_id);

alter table public.projects
  add column status_labels jsonb not null default '{}'::jsonb;

alter table public.project_members enable row level security;

create policy "project_members_all_authenticated" on public.project_members
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

-- El creador del proyecto queda como miembro automáticamente, incluso si el
-- insert no pasa por la server action (p. ej. SQL directo).
create function public.add_project_creator_as_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.created_by is not null then
    insert into public.project_members (project_id, user_id)
    values (new.id, new.created_by)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger projects_add_creator_as_member
  after insert on public.projects
  for each row execute function public.add_project_creator_as_member();

-- Respalda a los proyectos ya existentes: su creador queda como miembro.
insert into public.project_members (project_id, user_id)
select id, created_by from public.projects
where created_by is not null
on conflict do nothing;
