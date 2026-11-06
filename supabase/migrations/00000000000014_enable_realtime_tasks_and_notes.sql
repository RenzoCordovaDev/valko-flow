-- Replica identity full: sin esto, el evento DELETE solo trae la primary
-- key en la fila "old", y Realtime no puede evaluar la política de RLS
-- (que depende de project_id / created_by / user_id) para decidir a quién
-- entregarle el evento, así que el borrado nunca llegaría a los clientes.
alter table public.tasks replica identity full;
alter table public.notes replica identity full;
alter table public.note_tagged_members replica identity full;

alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.notes;
alter publication supabase_realtime add table public.note_tagged_members;
