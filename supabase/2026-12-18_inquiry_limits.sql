-- Contact form spam limits.
-- At most 3 enquiries an hour from one email, and 30 an hour in total,
-- so a script can't flood the inbox. Safe to run more than once.

create index if not exists public_inquiries_email_idx
  on public.public_inquiries (lower(email), created_at desc);

create or replace function public.limit_public_inquiries()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.public_inquiries
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'You have sent a few messages already. We will reply soon, or try again in an hour.';
  end if;
  if (select count(*) from public.public_inquiries
      where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'We are getting a lot of messages right now. Please try again in an hour.';
  end if;
  -- Visitors can't choose the status of their own message.
  new.status := 'new';
  return new;
end;
$$;

revoke execute on function public.limit_public_inquiries() from public, anon, authenticated;

drop trigger if exists limit_public_inquiries on public.public_inquiries;
create trigger limit_public_inquiries
  before insert on public.public_inquiries
  for each row execute function public.limit_public_inquiries();
