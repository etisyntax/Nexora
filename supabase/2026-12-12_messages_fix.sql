-- =====================================================================
-- Nexora: project chat rules (December 2026)
--
-- Lets the client and the assigned developer on a project read and send
-- chat messages, and lets admins read every project chat. Nobody else can.
-- Safe to run more than once. It only adds rules, it never deletes data.
-- =====================================================================

alter table public.messages enable row level security;

grant select, insert on public.messages to authenticated;

-- True when the signed-in user is the client or the developer on a project.
create or replace function public.nx_is_project_member(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects
    where id = p_project
      and (client_id = auth.uid() or assigned_employee_id = auth.uid())
  )
$$;

grant execute on function public.nx_is_project_member(uuid) to authenticated;

drop policy if exists "chat: members and admins can read" on public.messages;
create policy "chat: members and admins can read"
  on public.messages for select
  to authenticated
  using (
    public.nx_current_role() = 'admin'
    or public.nx_is_project_member(project_id)
  );

drop policy if exists "chat: members can send as themselves" on public.messages;
create policy "chat: members can send as themselves"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.nx_is_project_member(project_id)
  );
