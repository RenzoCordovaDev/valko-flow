-- Permite archivar proyectos (se ocultan de la lista principal).

alter table public.projects
  add column is_archived boolean not null default false;

create index projects_is_archived_idx on public.projects (is_archived);
