-- Lock down trigger-only SECURITY DEFINER functions: stable search_path,
-- and no direct RPC execution by anon/authenticated/public.

alter function public.set_updated_at() set search_path = public;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_task_creation() from public, anon, authenticated;
revoke execute on function public.log_task_changes() from public, anon, authenticated;
