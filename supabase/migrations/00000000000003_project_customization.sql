-- Personalización de proyectos: icono/color, anclado, orden manual y estado propio.

alter table public.projects
  add column icon text,
  add column color text,
  add column is_pinned boolean not null default false,
  add column position integer not null default 0,
  add column status task_status not null default 'new';

-- Conserva el orden actual (por fecha de creación) como posición inicial.
with ordered as (
  select id, row_number() over (order by created_at asc) - 1 as rn
  from public.projects
)
update public.projects p
set position = ordered.rn
from ordered
where p.id = ordered.id;

create index projects_position_idx on public.projects (is_pinned desc, position);
