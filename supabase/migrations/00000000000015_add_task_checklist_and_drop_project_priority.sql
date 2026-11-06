create table public.task_checklist_items (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  content text not null,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.task_checklist_items enable row level security;

create policy "task_checklist_items_all_members" on public.task_checklist_items
  for all to authenticated
  using (exists (
    select 1 from public.tasks t
    where t.id = task_checklist_items.task_id and private.is_project_member(t.project_id)
  ))
  with check (exists (
    select 1 from public.tasks t
    where t.id = task_checklist_items.task_id and private.is_project_member(t.project_id)
  ));

-- El flag "foco principal" de proyectos quedó sin uso: el dashboard ahora
-- muestra los proyectos anclados (is_pinned), que es el mismo concepto de
-- "importante" que ya existía para ordenar /projects.
alter table public.projects drop column is_priority;
