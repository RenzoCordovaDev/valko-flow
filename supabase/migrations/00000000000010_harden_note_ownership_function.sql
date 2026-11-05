-- El linter de seguridad marca public.user_owns_note() porque, al vivir en
-- el esquema "public", PostgREST la expone como un endpoint RPC público
-- (/rest/v1/rpc/user_owns_note) aunque solo se pensó para uso interno de
-- las políticas RLS. Se mueve a un esquema "private" (no expuesto por
-- PostgREST): las políticas pueden seguir llamándola por su nombre
-- calificado sin que quede como endpoint público.

create schema if not exists private;

create function private.user_owns_note(p_note_id uuid)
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

grant execute on function private.user_owns_note(uuid) to authenticated;

drop policy "note_tagged_members_manage_own_notes" on public.note_tagged_members;

create policy "note_tagged_members_manage_own_notes" on public.note_tagged_members
  for all to authenticated
  using (
    user_id = auth.uid()
    or private.user_owns_note(note_id)
  )
  with check (
    private.user_owns_note(note_id)
  );

revoke execute on function public.user_owns_note(uuid) from authenticated;
drop function public.user_owns_note(uuid);
