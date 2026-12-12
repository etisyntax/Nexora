-- =====================================================================
-- Nexora: collaboration upgrade (December 2026)
--
-- Adds:
--   1. ticket_replies           conversations on support tickets
--      set_ticket_status()      resolve or reopen a ticket safely
--      support_tickets.project_id  link a ticket to a project
--   2. team_notes               private developer <-> admin notes per project
--   3. project_flags            "Flag to admin" from developers
--   4. messages.read_at         "Seen" in the project chat
--   5. A safety trigger so clients can only approve or request changes
--      on their own projects, and cannot edit anything else.
--
-- Safe to run more than once. Every new table has row level security,
-- and clients can never read team notes or flags.
-- =====================================================================


-- ---------- Helpers ----------

-- Role of the signed-in user, read from profiles. security definer so it
-- works inside policies without recursion.
create or replace function public.nx_current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role::text from public.profiles where id = auth.uid()
$$;

-- True when the signed-in user is the assigned developer on a project.
create or replace function public.nx_is_assigned_employee(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects
    where id = p_project and assigned_employee_id = auth.uid()
  )
$$;


-- ---------- 1. Ticket conversations ----------

alter table public.support_tickets
  add column if not exists project_id uuid references public.projects(id) on delete set null;

create table if not exists public.ticket_replies (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists ticket_replies_ticket_idx on public.ticket_replies(ticket_id, created_at);

alter table public.ticket_replies enable row level security;

drop policy if exists "ticket replies: read own or admin" on public.ticket_replies;
create policy "ticket replies: read own or admin"
  on public.ticket_replies for select
  using (
    public.nx_current_role() = 'admin'
    or exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.client_id = auth.uid()
    )
  );

drop policy if exists "ticket replies: write own or admin" on public.ticket_replies;
create policy "ticket replies: write own or admin"
  on public.ticket_replies for insert
  with check (
    author_id = auth.uid()
    and (
      public.nx_current_role() = 'admin'
      or exists (
        select 1 from public.support_tickets t
        where t.id = ticket_id and t.client_id = auth.uid()
      )
    )
  );


-- Open or resolve a ticket. Admins can change any ticket; a client only
-- their own. Runs as a function so clients need no update rights on the
-- table itself.
create or replace function public.set_ticket_status(p_ticket uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status not in ('open', 'resolved') then
    raise exception 'Unknown ticket status.';
  end if;

  if public.nx_current_role() is distinct from 'admin' and not exists (
    select 1 from public.support_tickets
    where id = p_ticket and client_id = auth.uid()
  ) then
    raise exception 'You can only update your own tickets.';
  end if;

  execute format('update public.support_tickets set status = %L where id = %L', p_status, p_ticket);
end;
$$;

grant execute on function public.set_ticket_status(uuid, text) to authenticated;


-- ---------- 2. Team notes (never visible to clients) ----------

create table if not exists public.team_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists team_notes_project_idx on public.team_notes(project_id, created_at);

alter table public.team_notes enable row level security;

drop policy if exists "team notes: admin or assigned developer can read" on public.team_notes;
create policy "team notes: admin or assigned developer can read"
  on public.team_notes for select
  using (
    public.nx_current_role() = 'admin'
    or public.nx_is_assigned_employee(project_id)
  );

drop policy if exists "team notes: admin or assigned developer can write" on public.team_notes;
create policy "team notes: admin or assigned developer can write"
  on public.team_notes for insert
  with check (
    author_id = auth.uid()
    and (
      public.nx_current_role() = 'admin'
      or public.nx_is_assigned_employee(project_id)
    )
  );


-- ---------- 3. Flag to admin ----------

create table if not exists public.project_flags (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  raised_by uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('blocked', 'scope_change', 'more_time', 'other')),
  details text,
  status text not null default 'open' check (status in ('open', 'handled')),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid references public.profiles(id) on delete set null
);

create index if not exists project_flags_open_idx on public.project_flags(status, created_at);

alter table public.project_flags enable row level security;

drop policy if exists "flags: admin or assigned developer can read" on public.project_flags;
create policy "flags: admin or assigned developer can read"
  on public.project_flags for select
  using (
    public.nx_current_role() = 'admin'
    or public.nx_is_assigned_employee(project_id)
  );

drop policy if exists "flags: assigned developer can raise" on public.project_flags;
create policy "flags: assigned developer can raise"
  on public.project_flags for insert
  with check (
    raised_by = auth.uid()
    and (
      public.nx_current_role() = 'admin'
      or public.nx_is_assigned_employee(project_id)
    )
  );

drop policy if exists "flags: admin can handle" on public.project_flags;
create policy "flags: admin can handle"
  on public.project_flags for update
  using (public.nx_current_role() = 'admin')
  with check (public.nx_current_role() = 'admin');


-- ---------- 4. "Seen" in the project chat ----------

alter table public.messages add column if not exists read_at timestamptz;

-- Marks the other person's messages as read. Runs as a function so no
-- update policy on messages is needed, and it only works for people who
-- belong to the project.
create or replace function public.mark_project_messages_read(p_project uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.projects p
    where p.id = p_project
      and (p.client_id = auth.uid() or p.assigned_employee_id = auth.uid())
  ) then
    return;
  end if;

  update public.messages
     set read_at = now()
   where project_id = p_project
     and sender_id <> auth.uid()
     and read_at is null;
end;
$$;

grant execute on function public.mark_project_messages_read(uuid) to authenticated;


-- ---------- 5. Approval safety for clients ----------

-- A client may only move their project from review to completed (approve)
-- or back to in progress (request changes). Nothing else on the row.
create or replace function public.nx_guard_client_project_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ignored text[] := array['status', 'progress_percent', 'updated_at'];
begin
  if public.nx_current_role() is distinct from 'client' then
    return new;
  end if;

  if old.client_id is distinct from auth.uid() then
    raise exception 'You can only update your own projects.';
  end if;

  if (to_jsonb(new) - ignored) is distinct from (to_jsonb(old) - ignored) then
    raise exception 'Clients can only approve work or request changes.';
  end if;

  if old.status = 'completed' then
    raise exception 'This project is already completed.';
  end if;

  -- Approve: only once work has started.
  if new.status = 'completed'
     and old.status in ('under_review_by_client', 'in_progress', 'approved') then
    return new;
  end if;

  -- Request changes: only while a handover is waiting for review.
  if new.status = 'in_progress' and old.status = 'under_review_by_client'
     and new.progress_percent is not distinct from old.progress_percent then
    return new;
  end if;

  raise exception 'Clients can only approve work or request changes.';
end;
$$;

drop trigger if exists nx_guard_client_project_update on public.projects;
create trigger nx_guard_client_project_update
  before update on public.projects
  for each row execute function public.nx_guard_client_project_update();


-- ---------- Access for signed-in users ----------
-- Row level security above decides which rows each person can touch.

grant select, insert on public.ticket_replies to authenticated;
grant select, insert on public.team_notes to authenticated;
grant select, insert, update on public.project_flags to authenticated;
grant execute on function public.nx_current_role() to authenticated;
grant execute on function public.nx_is_assigned_employee(uuid) to authenticated;


-- ---------- Live updates ----------
-- Wrapped in a block because the Supabase SQL editor rejects a bare
-- "alter publication". Adding a table twice is ignored.

do $$
declare
  t text;
begin
  foreach t in array array['ticket_replies', 'team_notes', 'project_flags'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end
$$;
