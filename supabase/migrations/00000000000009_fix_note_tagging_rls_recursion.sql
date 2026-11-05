-- La política de "notes" (select) consulta note_tagged_members, y la de
-- note_tagged_members consultaba notes de vuelta: Postgres detecta esa
-- referencia cruzada como "infinite recursion detected in policy" en
-- cuanto se embebe la relación (p. ej. notes -> note_tagged_members en
-- un select de PostgREST). Se rompe el ciclo con una función
-- security definer: su consulta interna no vuelve a evaluar RLS de
-- "notes", así que ya no hay recursión.

create function public.user_owns_note(p_note_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.notes where id = p_note_id and created_by = auth.uid()
  );
$$;

grant execute on function public.user_owns_note(uuid) to authenticated;

drop policy "note_tagged_members_manage_own_notes" on public.note_tagged_members;

create policy "note_tagged_members_manage_own_notes" on public.note_tagged_members
  for all to authenticated
  using (
    user_id = auth.uid()
    or public.user_owns_note(note_id)
  )
  with check (
    public.user_owns_note(note_id)
  );
