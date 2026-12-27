-- اختبار الصلاحيات محليًا: يحاكي مخطط auth وrealtime ثم يجرّب ما يجب أن يُمنع.
\set ON_ERROR_STOP on
create role anon; create role authenticated; create schema auth; create schema realtime;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
create table realtime.messages (id int); alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql stable as $$ select current_setting('request.topic', true) $$;
grant usage on schema auth, realtime, public to anon, authenticated; grant execute on all functions in schema auth, realtime to anon, authenticated; grant select, insert on realtime.messages to authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated; -- كما في Supabase
\ir migrations/0001_samar.sql
\ir migrations/0002_execute.sql
insert into auth.users select ('00000000-0000-0000-0000-00000000000' || g)::uuid from generate_series(1, 9) g;
insert into public.moderators values ('00000000-0000-0000-0000-000000000009');
create function t(ok boolean, msg text) returns void language plpgsql as $$ begin if ok is not true then raise exception 'FAIL: %', msg; end if; raise notice 'ok: %', msg; end $$;
create function denied(q text, msg text) returns void language plpgsql as $$ declare n int; begin begin execute q; get diagnostics n = row_count; exception when others then raise notice 'ok: %', msg; return; end; if n > 0 then raise exception 'FAIL: %', msg; end if; raise notice 'ok: %', msg; end $$;
create function u(k int) returns void language sql as $$ select set_config('request.uid', '00000000-0000-0000-0000-00000000000' || k, false) $$;
grant execute on function t, denied, u to authenticated, anon;
set role authenticated;
select u(1); insert into shared_items (id, kind, title, license, status) values ('10000000-0000-0000-0000-000000000001', 'character', 'c1', 'CC BY', 'approved');
select t((select status from shared_items where title = 'c1') = 'pending', 'store item waits for review even if the client says approved');
select denied($$insert into shared_items (kind, title) values ('design', 'x')$$, 'license is required');
update shared_items set status = 'approved' where title = 'c1'; select t((select status from shared_items where title = 'c1') = 'pending', 'owner cannot approve own item');
insert into shared_items (id, kind, title, visibility) values ('10000000-0000-0000-0000-000000000002', 'studyroom', 'private room', 'private');
select t((select code(s) from shared_items s where title = 'private room') is not null, 'owner sees the invite code');
select set_config('samar.t', (select code(s) from shared_items s where title = 'private room'), false);
insert into shared_items (id, kind, title) values ('10000000-0000-0000-0000-000000000003', 'class', 'class one');
insert into shared_items (id, kind, title, parent) values ('10000000-0000-0000-0000-000000000004', 'assignment', 'hw', '10000000-0000-0000-0000-000000000003');
insert into user_state (data) values ('{"a":1}');
select u(2);
select t(not exists (select 1 from shared_items where title in ('c1', 'private room')), 'others cannot see pending or private items');
select t(not exists (select 1 from user_state), 'others cannot read my data');
select denied($$update shared_items set title = 'h' where id = '10000000-0000-0000-0000-000000000003'$$, 'others cannot edit');
select denied($$insert into memberships (item) values ('10000000-0000-0000-0000-000000000002')$$, 'private room needs the code');
select denied($$insert into shared_items (kind, title, parent) values ('assignment', 'fake', '10000000-0000-0000-0000-000000000003')$$, 'only the teacher assigns');
select denied($$insert into shared_items (kind, title, parent) values ('comment', 'x', '10000000-0000-0000-0000-000000000002')$$, 'no comment on hidden items');
select denied($$select * from invites$$, 'codes are not readable'); select denied($$insert into moderators values (auth.uid())$$, 'no self-promotion'); select denied($$update ai_usage set n = 0$$, 'cannot reset AI quota');
select set_config('request.topic', 'room:10000000-0000-0000-0000-000000000002', false); select denied($$insert into realtime.messages values (1)$$, 'cannot enter a private channel');
select set_config('request.topic', 'room:anything', false); select denied($$insert into realtime.messages values (1)$$, 'malformed channel refused');
select t(join_by_code('WRONG') is null, 'wrong code'); select t(join_by_code(current_setting('samar.t')) is not null, 'right code joins');
select t(exists (select 1 from shared_items where title = 'private room'), 'member sees the room');
select set_config('request.topic', 'room:10000000-0000-0000-0000-000000000002', false); insert into realtime.messages values (1); select t(true, 'member enters the channel');
insert into memberships (item) values ('10000000-0000-0000-0000-000000000003');
insert into shared_items (kind, title, parent) values ('submission', 'my answer', '10000000-0000-0000-0000-000000000004');
select u(3); insert into memberships (item) values ('10000000-0000-0000-0000-000000000003'); select t(not exists (select 1 from shared_items where title = 'my answer'), 'classmates cannot read my submission');
select u(1); select t(exists (select 1 from shared_items where title = 'my answer'), 'the teacher can');
select t(take_ai_credit(2) and take_ai_credit(2) and not take_ai_credit(2), 'AI daily limit');
select u(2); insert into messages (recipient, body) values ('00000000-0000-0000-0000-000000000001', 'hi'); select u(3); select t(not exists (select 1 from messages), 'messages are private');
select u(1); insert into blocks (blocked) values ('00000000-0000-0000-0000-000000000002'); select denied($$update messages set body = 'edited'$$, 'recipient cannot rewrite a message'); select u(2); select denied($$insert into messages (recipient, body) values ('00000000-0000-0000-0000-000000000001', 'again')$$, 'blocked sender');
select u(9); update shared_items set status = 'approved' where title = 'c1'; select u(2); select t(exists (select 1 from shared_items where title = 'c1'), 'moderator approval publishes');
select u(1); update shared_items set body = '{"text":"new"}' where title = 'c1'; select t((select status from shared_items where title = 'c1') = 'pending', 'editing sends it back to review'); select u(9); update shared_items set status = 'approved' where title = 'c1';
do $$ begin for k in 2..6 loop perform u(k); insert into reports (item, reason) values ('10000000-0000-0000-0000-000000000001', 'r'); end loop; end $$;
select u(7); select t(not exists (select 1 from shared_items where title = 'c1'), 'five reports hide an item until review');
reset role; set role anon; select set_config('request.uid', '', false); select t(not exists (select 1 from shared_items where title in ('c1','private room','my answer')) and exists (select 1 from shared_items where title = 'class one'), 'visitors see public items only');

reset role; set role authenticated; select u(1); select delete_account(); reset role; select t(not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000001') and not exists (select 1 from shared_items where title = 'c1') and exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000002'), 'account deletion removes only my data');
select t(not has_function_privilege('anon', 'public.delete_account()', 'execute') and not has_function_privilege('anon', 'public.take_ai_credit(int)', 'execute') and not has_function_privilege('authenticated', 'public.stamp_item()', 'execute') and has_function_privilege('authenticated', 'public.take_ai_credit(int)', 'execute'), 'only intended functions are callable');
