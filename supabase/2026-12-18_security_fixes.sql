-- Security fixes found by the audit (Dec 2026). Safe to run more than once.

-- 1. The invoices view now follows the invoices table's security rules,
--    so each client sees only their own invoices through it, as on the table.
alter view public.invoices_with_current_status set (security_invoker = true);

-- 2. Only an admin can change anyone's role or account status.
--    Signed-in users can still edit the rest of their own profile.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_role text;
begin
  -- No signed-in user: the SQL editor or the sign-up trigger. Allowed.
  if auth.uid() is null then
    return new;
  end if;

  select role into caller_role from public.profiles where id = auth.uid();
  if coalesce(caller_role, '') = 'admin' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role in ('admin', 'employee') then
      raise exception 'Only an admin can give that role';
    end if;
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'Only an admin can change roles';
  end if;
  if (to_jsonb(new) -> 'is_active') is distinct from (to_jsonb(old) -> 'is_active') then
    raise exception 'Only an admin can change account status';
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_profile_role() from public, anon, authenticated;

drop trigger if exists guard_profile_role on public.profiles;
create trigger guard_profile_role
  before insert or update on public.profiles
  for each row execute function public.guard_profile_role();
