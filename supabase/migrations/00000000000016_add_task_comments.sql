create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  content text not null,
  created_at timestamptz not null default now()
);

create index task_comments_task_id_idx on public.task_comments (task_id);

alter table public.task_comments enable row level security;

create policy "task_comments_select_members" on public.task_comments
  for select to authenticated
  using (exists (
    select 1 from public.tasks t
    where t.id = task_comments.task_id and private.is_project_member(t.project_id)
  ));

create policy "task_comments_insert_members" on public.task_comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.tasks t
      where t.id = task_comments.task_id and private.is_project_member(t.project_id)
    )
  );

-- El comentario es una traza histórica: solo su autor puede borrarlo (para
-- corregir un error propio), nadie puede editarlo ni borrar el de otro.
create policy "task_comments_delete_own" on public.task_comments
  for delete to authenticated
  using (author_id = auth.uid());
