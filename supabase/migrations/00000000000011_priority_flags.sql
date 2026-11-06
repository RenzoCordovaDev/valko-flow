-- Marcado de prioridad/foco principal para notas y proyectos: alimenta la
-- nueva página de Inicio (información que requiere atención, sin tener
-- que revisar todo Herramientas/Proyectos).

alter table public.notes
  add column is_priority boolean not null default false;

alter table public.projects
  add column is_priority boolean not null default false;

create index notes_is_priority_idx on public.notes (is_priority) where is_priority;
create index projects_is_priority_idx on public.projects (is_priority) where is_priority;
