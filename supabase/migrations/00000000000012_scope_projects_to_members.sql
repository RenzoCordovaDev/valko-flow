-- BUGFIX URGENTE: las políticas de projects/tasks (y tablas relacionadas)
-- eran "cualquier autenticado puede ver/editar todo" (posture v1 original).
-- Con miembros reales por proyecto, eso significa que agregar a alguien
-- como miembro de UN proyecto le da acceso de lectura/escritura a TODOS
-- los proyectos de la cuenta. Se reemplaza por "solo los miembros del
-- proyecto pueden ver/editar sus datos".
--
-- Función security definer (mismo patrón que private.user_owns_note):
-- evita que la política de project_members se vuelva recursiva consigo
-- misma al consultarse desde las políticas de projects/tasks/etc.
create function private.is_project_member(p_project_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.project_members pm
    where pm.project_id = p_project_id and pm.user_id = auth.uid()
  );
$$;

grant execute on function private.is_project_member(uuid) to authenticated;

-- projects: cualquiera puede crear (queda como miembro automáticamente
-- por el trigger existente); ver/editar/borrar solo si es miembro.
drop policy "projects_all_authenticated" on public.projects;

create policy "projects_select_members" on public.projects
  for select to authenticated
  using (private.is_project_member(id));

create policy "projects_insert_own" on public.projects
  for insert to authenticated
  with check (created_by = auth.uid());

create policy "projects_update_members" on public.projects
  for update to authenticated
  using (private.is_project_member(id))
  with check (private.is_project_member(id));

create policy "projects_delete_members" on public.projects
  for delete to authenticated
  using (private.is_project_member(id));

-- tasks: todo (select/insert/update/delete) requiere ser miembro del
-- proyecto de la tarea.
drop policy "tasks_all_authenticated" on public.tasks;

create policy "tasks_all_members" on public.tasks
  for all to authenticated
  using (private.is_project_member(project_id))
  with check (private.is_project_member(project_id));

-- task_links / task_history / task_tagged_members: se validan contra el
-- proyecto de la tarea a la que pertenecen.
drop policy "task_links_all_authenticated" on public.task_links;

create policy "task_links_all_members" on public.task_links
  for all to authenticated
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_links.task_id and private.is_project_member(t.project_id)
    )
  )
  with check (
    exists (
      select 1 from public.tasks t
      where t.id = task_links.task_id and private.is_project_member(t.project_id)
    )
  );

drop policy "task_history_select_authenticated" on public.task_history;

create policy "task_history_select_members" on public.task_history
  for select to authenticated
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_history.task_id and private.is_project_member(t.project_id)
    )
  );

drop policy "task_tagged_members_all_authenticated" on public.task_tagged_members;

create policy "task_tagged_members_all_members" on public.task_tagged_members
  for all to authenticated
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_tagged_members.task_id and private.is_project_member(t.project_id)
    )
  )
  with check (
    exists (
      select 1 from public.tasks t
      where t.id = task_tagged_members.task_id and private.is_project_member(t.project_id)
    )
  );

-- project_links / project_attachments: directo contra el proyecto.
drop policy "project_links_all_authenticated" on public.project_links;

create policy "project_links_all_members" on public.project_links
  for all to authenticated
  using (private.is_project_member(project_id))
  with check (private.is_project_member(project_id));

drop policy "project_attachments_all_authenticated" on public.project_attachments;

create policy "project_attachments_all_members" on public.project_attachments
  for all to authenticated
  using (private.is_project_member(project_id))
  with check (private.is_project_member(project_id));

-- project_members: solo compañeros de proyecto pueden verse entre sí, y
-- solo un miembro existente puede agregar/quitar miembros de su propio
-- proyecto (ya no cualquier autenticado puede sumarse a cualquier
-- proyecto ajeno).
drop policy "project_members_all_authenticated" on public.project_members;

create policy "project_members_select_fellow_members" on public.project_members
  for select to authenticated
  using (private.is_project_member(project_id));

create policy "project_members_insert_by_members" on public.project_members
  for insert to authenticated
  with check (private.is_project_member(project_id));

create policy "project_members_delete_by_members" on public.project_members
  for delete to authenticated
  using (private.is_project_member(project_id));
