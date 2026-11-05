-- Configuración de proyecto (enlaces, capturas) y etiquetado de miembros
-- en tareas y notas.

create table public.project_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  url text not null,
  label text,
  created_at timestamptz not null default now()
);

create table public.project_attachments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  storage_path text not null,
  label text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index project_links_project_id_idx on public.project_links (project_id);
create index project_attachments_project_id_idx on public.project_attachments (project_id);

alter table public.project_links enable row level security;
alter table public.project_attachments enable row level security;

create policy "project_links_all_authenticated" on public.project_links
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "project_attachments_all_authenticated" on public.project_attachments
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

-- Miembros etiquetados en una tarea ("watchers"), separado del responsable
-- único (assignee_id). Las tareas ya son abiertas a cualquier autenticado,
-- así que el etiquetado sigue la misma política v1.
create table public.task_tagged_members (
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  tagged_by uuid references public.profiles (id) on delete set null,
  tagged_at timestamptz not null default now(),
  primary key (task_id, user_id)
);

create index task_tagged_members_user_id_idx on public.task_tagged_members (user_id);

alter table public.task_tagged_members enable row level security;

create policy "task_tagged_members_all_authenticated" on public.task_tagged_members
  for all to authenticated using (auth.uid() is not null) with check (auth.uid() is not null);

-- Miembros etiquetados en una nota: a diferencia de las tareas, las notas
-- son privadas por defecto (ver 00000000000007_notes.sql), así que
-- etiquetar a alguien debe ampliar quién puede *ver* la nota, sin darle
-- permiso de edición. Solo la autora puede crear/quitar etiquetas; un
-- miembro etiquetado puede ver su propia fila (y quitarse) pero no agregar.
create table public.note_tagged_members (
  note_id uuid not null references public.notes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  tagged_by uuid references public.profiles (id) on delete set null,
  tagged_at timestamptz not null default now(),
  primary key (note_id, user_id)
);

create index note_tagged_members_user_id_idx on public.note_tagged_members (user_id);

alter table public.note_tagged_members enable row level security;

create policy "note_tagged_members_manage_own_notes" on public.note_tagged_members
  for all to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.notes n
      where n.id = note_tagged_members.note_id and n.created_by = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.notes n
      where n.id = note_tagged_members.note_id and n.created_by = auth.uid()
    )
  );

-- Reemplaza la política única "notes_all_own" por una por operación: el
-- select ahora también cubre a quien fue etiquetado en la nota, pero
-- insert/update/delete siguen restringidos a la autora.
drop policy "notes_all_own" on public.notes;

create policy "notes_select_own_or_tagged" on public.notes
  for select to authenticated
  using (
    created_by = auth.uid()
    or exists (
      select 1 from public.note_tagged_members ntm
      where ntm.note_id = notes.id and ntm.user_id = auth.uid()
    )
  );

create policy "notes_insert_own" on public.notes
  for insert to authenticated with check (created_by = auth.uid());

create policy "notes_update_own" on public.notes
  for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

create policy "notes_delete_own" on public.notes
  for delete to authenticated using (created_by = auth.uid());

-- Bucket de capturas/adjuntos de proyecto: público para lectura (consistente
-- con que los datos de proyecto ya son visibles a cualquier autenticado),
-- pero solo usuarios autenticados pueden subir o borrar archivos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-attachments',
  'project-attachments',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
);

create policy "project_attachments_storage_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'project-attachments');

create policy "project_attachments_storage_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'project-attachments');
