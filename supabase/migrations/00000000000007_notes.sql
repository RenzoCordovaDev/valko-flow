-- Notas rápidas: captura de texto libre, privada de quien la crea, que
-- opcionalmente se asocia a un proyecto y puede convertirse en una tarea.

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  converted_task_id uuid references public.tasks (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notes_created_by_idx on public.notes (created_by);
create index notes_project_id_idx on public.notes (project_id);

create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- RLS: a diferencia de proyectos/tareas (abiertos a cualquier autenticado),
-- las notas son un espacio de captura personal: solo quien la creó puede
-- verla o modificarla, incluso después de asociarla a un proyecto.
alter table public.notes enable row level security;

create policy "notes_all_own" on public.notes
  for all to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());
