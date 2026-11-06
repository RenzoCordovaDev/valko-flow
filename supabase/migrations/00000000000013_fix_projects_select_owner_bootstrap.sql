-- El INSERT...RETURNING de un proyecto nuevo evalúa la política de SELECT
-- antes de que el trigger projects_add_creator_as_member alcance a insertar
-- la fila en project_members, así que is_project_member(id) todavía es
-- false en ese instante y el insert fallaba con "violates row-level
-- security policy for table projects". El dueño debe poder ver su propio
-- proyecto de inmediato, sin depender de esa fila.
drop policy "projects_select_members" on public.projects;

create policy "projects_select_members" on public.projects
  for select to authenticated
  using (private.is_project_member(id) or created_by = auth.uid());
