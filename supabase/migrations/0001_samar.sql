-- قاعدة بيانات سَمَر. كل جدول محمي بـ RLS، والصلاحيات تُفرض هنا لا في المتصفح.
create table public.user_state (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null check (pg_column_size(data) < 8000000),
  updated_at timestamptz not null default now()
);
create table public.moderators (user_id uuid primary key references auth.users on delete cascade);
create table public.shared_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('character','mix','room','design','sound','motion','ui','scene','studyroom','guild','challenge','club','class','lecture','workshop','contest','discussion','poetry','reading','comment','assignment','submission','material','review')),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  owner_name text not null default '' check (char_length(owner_name) <= 40),
  title text not null check (char_length(title) between 1 and 160),
  body jsonb not null default '{}' check (pg_column_size(body) < 600000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  visibility text not null default 'public' check (visibility in ('public','private')),
  license text not null default '', lang text not null default 'ar',
  parent uuid references public.shared_items on delete cascade,
  created_at timestamptz not null default now(),
  search tsvector generated always as (to_tsvector('simple', title || ' ' || coalesce(body->>'text',''))) stored
);
create index on public.shared_items (kind, created_at desc);
create index on public.shared_items (parent, created_at desc);
create index on public.shared_items (owner);
create index on public.shared_items using gin (search);
create table public.memberships (
  item uuid not null references public.shared_items on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  joined_at timestamptz not null default now(), primary key (item, user_id)
);
create index on public.memberships (user_id);
-- رموز الدعوة في جدول مستقل لا يقرؤه إلا صاحب الغرفة
create table public.invites (item uuid primary key references public.shared_items on delete cascade, code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)));
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null default auth.uid() references auth.users on delete cascade, sender_name text not null default '' check (char_length(sender_name) <= 40),
  recipient uuid not null references auth.users on delete cascade,
  kind text not null default 'text' check (kind in ('text','gift')), body text not null check (char_length(body) between 1 and 2000),
  read_at timestamptz, created_at timestamptz not null default now()
);
create index on public.messages (recipient, created_at desc);
create index on public.messages (sender, created_at desc);
create table public.blocks (user_id uuid not null default auth.uid() references auth.users on delete cascade, blocked uuid not null references auth.users on delete cascade, primary key (user_id, blocked));
create table public.reports (id uuid primary key default gen_random_uuid(), item uuid not null references public.shared_items on delete cascade, reporter uuid not null default auth.uid() references auth.users on delete cascade, reason text not null check (char_length(reason) <= 500), created_at timestamptz not null default now(), unique (item, reporter));
create table public.ai_usage (user_id uuid not null references auth.users on delete cascade, day date not null default current_date, n int not null default 0, primary key (user_id, day));

create function public.is_moderator() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.moderators where user_id = (select auth.uid())) $$;
create function public.is_member(i uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.memberships where item = i and user_id = (select auth.uid())) $$;
create function public.owns(i uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.shared_items where id = i and owner = (select auth.uid())) $$;
-- رؤية العنصر: صاحبه ومشرفو الموقع دائمًا، والعام المعتمد للجميع، والخاص لأعضائه. الأبناء يتبعون أباهم، والتسليم لا يراه إلا الطالب والأستاذ.
create function public.can_see(i uuid) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare r public.shared_items; me uuid := auth.uid();
begin
  select * into r from public.shared_items where id = i;
  if not found then return false; end if;
  if r.owner = me or public.is_moderator() then return true; end if;
  if r.status <> 'approved' then return false; end if;
  if r.kind = 'submission' then return r.parent is not null and exists (select 1 from public.shared_items a join public.shared_items c on c.id = a.parent where a.id = r.parent and c.owner = me); end if;
  if r.parent is not null then return public.can_see(r.parent) and (r.visibility = 'public' or public.is_member(r.parent)); end if;
  return r.visibility = 'public' or public.is_member(i);
end $$;
create function public.stamp_item() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.owner := auth.uid(); new.created_at := now();
    -- أعمال المتجر تنتظر المراجعة، والنقاش والصفوف والغرف تظهر فورًا وتخضع للبلاغات
    new.status := case when new.kind in ('character','mix','room','design','sound','motion','ui','scene') then 'pending' else 'approved' end;
    if new.kind in ('character','mix','room','design','sound','motion','ui','scene') and new.license = '' then raise exception 'license required'; end if;
    if new.kind in ('assignment','material') and not public.owns(new.parent) then raise exception 'only the teacher can post this'; end if;
    if new.kind in ('comment','submission','review') and (new.parent is null or not public.can_see(new.parent)) then raise exception 'parent not visible'; end if;
    if (select count(*) from public.shared_items where owner = new.owner and created_at > now() - interval '1 hour') >= 60 then raise exception 'slow down'; end if;
  else
    new.id := old.id; new.owner := old.owner; new.kind := old.kind; new.parent := old.parent; new.created_at := old.created_at;
    if not public.is_moderator() and coalesce(current_setting('samar.system', true), '') <> '1' then new.status := case when old.kind in ('character','mix','room','design','sound','motion','ui','scene') and (new.body, new.title) is distinct from (old.body, old.title) then 'pending' else old.status end; end if;
  end if;
  return new;
end $$;
create trigger stamp_item before insert or update on public.shared_items for each row execute function public.stamp_item();
create function public.after_item() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.parent is null then insert into public.memberships (item, user_id) values (new.id, new.owner); if new.visibility = 'private' then insert into public.invites (item) values (new.id); end if; end if;
  return null;
end $$;
create trigger after_item after insert on public.shared_items for each row execute function public.after_item();
-- عمود محسوب: رمز الدعوة يظهر لصاحب الغرفة وحده
create function public.code(i public.shared_items) returns text language sql stable security definer set search_path = '' as $$ select v.code from public.invites v where v.item = i.id and i.owner = (select auth.uid()) $$;
create function public.join_by_code(c text) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid;
begin
  if auth.uid() is null then return null; end if;
  select item into i from public.invites where code = c;
  if i is not null then insert into public.memberships (item, user_id) values (i, auth.uid()) on conflict do nothing; end if;
  return i;
end $$;
create function public.hide_reported() returns trigger language plpgsql security definer set search_path = '' as $$
begin if (select count(*) from public.reports where item = new.item) >= 5 then perform set_config('samar.system', '1', true); update public.shared_items set status = 'pending' where id = new.item and status = 'approved'; perform set_config('samar.system', '', true); end if; return null; end $$;
create function public.stamp_message() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.blocks where user_id = new.recipient and blocked = auth.uid()) then raise exception 'blocked'; end if;
  if (select count(*) from public.messages where sender = auth.uid() and created_at > now() - interval '1 minute') >= 20 then raise exception 'slow down'; end if;
  new.sender := auth.uid(); new.created_at := now(); new.read_at := null; return new;
end $$;
create trigger stamp_message before insert on public.messages for each row execute function public.stamp_message();
create function public.take_ai_credit(daily_limit int) returns boolean language plpgsql security definer set search_path = '' as $$
declare k int;
begin
  if auth.uid() is null then return false; end if;
  insert into public.ai_usage as a (user_id, n) values (auth.uid(), 1) on conflict (user_id, day) do update set n = a.n + 1 returning n into k;
  return k <= daily_limit;
end $$;

alter table public.user_state enable row level security; alter table public.moderators enable row level security; alter table public.shared_items enable row level security; alter table public.memberships enable row level security; alter table public.invites enable row level security; alter table public.messages enable row level security; alter table public.blocks enable row level security; alter table public.reports enable row level security; alter table public.ai_usage enable row level security;
create policy own on public.user_state for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy see on public.shared_items for select to anon, authenticated using ((status = 'approved' and visibility = 'public' and parent is null) or owner = (select auth.uid()) or public.can_see(id));
create policy add on public.shared_items for insert to authenticated with check (owner = (select auth.uid()));
create policy edit on public.shared_items for update to authenticated using (owner = (select auth.uid()) or public.is_moderator()) with check (owner = (select auth.uid()) or public.is_moderator());
create policy del on public.shared_items for delete to authenticated using (owner = (select auth.uid()) or public.is_moderator());
create policy see on public.memberships for select to authenticated using (user_id = (select auth.uid()) or public.is_member(item) or public.owns(item));
create policy join_public on public.memberships for insert to authenticated with check (user_id = (select auth.uid()) and exists (select 1 from public.shared_items s where s.id = item and s.visibility = 'public' and s.status = 'approved'));
create policy quit on public.memberships for delete to authenticated using (user_id = (select auth.uid()) or public.owns(item));
create policy see on public.messages for select to authenticated using (sender = (select auth.uid()) or recipient = (select auth.uid()));
create policy send on public.messages for insert to authenticated with check (sender = (select auth.uid()));
create policy mark on public.messages for update to authenticated using (recipient = (select auth.uid())) with check (recipient = (select auth.uid()));
create policy del on public.messages for delete to authenticated using (sender = (select auth.uid()) or recipient = (select auth.uid()));
create policy own on public.blocks for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy add on public.reports for insert to authenticated with check (reporter = (select auth.uid()));
create policy see on public.reports for select to authenticated using (public.is_moderator());

create trigger hide_reported after insert on public.reports for each row execute function public.hide_reported();
revoke all on public.moderators, public.invites, public.ai_usage from anon, authenticated;
revoke all on public.user_state, public.shared_items, public.memberships, public.messages, public.blocks, public.reports from anon, authenticated;
grant select, insert, update on public.user_state to authenticated;
grant select on public.shared_items to anon, authenticated;
grant insert, update, delete on public.shared_items to authenticated;
grant select, insert, delete on public.memberships, public.blocks to authenticated;
grant select, insert, delete on public.messages to authenticated; grant update (read_at) on public.messages to authenticated;
grant select, insert on public.reports to authenticated;
revoke execute on all functions in schema public from public;
grant execute on function public.is_moderator(), public.is_member(uuid), public.owns(uuid), public.can_see(uuid), public.code(public.shared_items) to anon, authenticated;
-- حذف الحساب يحذف كل ما يتبعه (on delete cascade)
create function public.delete_account() returns void language sql security definer set search_path = '' as $$ delete from auth.users where id = (select auth.uid()) $$;
revoke execute on function public.delete_account() from public;
grant execute on function public.join_by_code(text), public.take_ai_credit(int), public.delete_account() to authenticated;

-- قنوات الغرف خاصة: لا يدخلها إلا من يرى الغرفة
create policy room_read on realtime.messages for select to authenticated using (realtime.topic() like 'room:%' and public.can_see(nullif(substring(realtime.topic() from '^room:([0-9a-f-]{36})$'), '')::uuid));
create policy room_write on realtime.messages for insert to authenticated with check (realtime.topic() like 'room:%' and public.can_see(nullif(substring(realtime.topic() from '^room:([0-9a-f-]{36})$'), '')::uuid));
