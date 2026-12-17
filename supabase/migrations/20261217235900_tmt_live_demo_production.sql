begin;
create schema tmt_live_test;
revoke all on schema tmt_live_test from public, anon, authenticated;

create table tmt_live_test.rooms (
 id uuid primary key default gen_random_uuid(),
 token_a uuid not null default gen_random_uuid(),
 token_b uuid not null default gen_random_uuid(),
 invite uuid not null default gen_random_uuid(),
 joined boolean not null default false,
 seen_a timestamptz not null default clock_timestamp(),
 seen_b timestamptz,
 expires timestamptz not null default clock_timestamp()+interval '2 hours',
 step integer not null default 0,
 phase text not null default 'def',
 picks_a integer[] not null default '{}',
 picks_b integer[] not null default '{}',
 locked_a boolean not null default false,
 locked_b boolean not null default false,
 defenders integer[],
 offers_a integer[],
 offers_b integer[],
 matches jsonb not null default '[]',
 reveal jsonb
);
alter table tmt_live_test.rooms enable row level security;
revoke all on tmt_live_test.rooms from public, anon, authenticated;

create function tmt_live_test.room(
 op text, room_id uuid default null, credential uuid default null,
 expected_step integer default null, selection integer[] default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 r tmt_live_test.rooms%rowtype;
 seat integer;
 used_a integer[];
 used_b integer[];
 pool_a integer[];
 pool_b integer[];
 allowed integer[];
 need integer;
 add_matches jsonb;
 response jsonb;
begin
 if op = 'create' then
  perform pg_catalog.pg_advisory_xact_lock(17121813);
  delete from tmt_live_test.rooms where expires < clock_timestamp();
  if (select count(*) from tmt_live_test.rooms) >= 100 then raise exception 'Live demo capacity'; end if;
  insert into tmt_live_test.rooms default values returning * into r;
  seat := 1;
 else
  select * into r from tmt_live_test.rooms where id = room_id and expires > clock_timestamp()
   and ((op = 'join' and credential = invite and not joined)
     or (op <> 'join' and (credential = token_a or (joined and credential = token_b)))) for update;
  if not found then raise exception 'Invalid or expired room access'; end if;
  seat := case when credential = r.token_a then 1 else 2 end;
 end if;

 if op = 'join' then r.joined := true; end if;
 if seat = 1 then r.seen_a := clock_timestamp(); else r.seen_b := clock_timestamp(); end if;

 if op in ('select','lock') then
  if not r.joined or r.phase = 'done' or expected_step is distinct from r.step then raise exception 'Pairing step changed'; end if;
  if (seat = 1 and r.locked_a) or (seat = 2 and r.locked_b) then raise exception 'Choice already locked'; end if;
  select coalesce(array_agg((m->>0)::int),'{}'),coalesce(array_agg((m->>1)::int),'{}')
   into used_a,used_b from jsonb_array_elements(r.matches) m;
  pool_a := array(select n from generate_series(0,7) n where not n = any(used_a));
  pool_b := array(select n from generate_series(0,7) n where not n = any(used_b));
  allowed := case when seat=1 then pool_a else pool_b end;
  need := 1;
  if r.phase = 'offer' then
   allowed := array_remove(allowed,r.defenders[seat]); need := 2;
  elsif r.phase = 'accept' then
   allowed := case when seat=1 then r.offers_b else r.offers_a end;
  end if;
  if op = 'lock' then selection := case when seat=1 then r.picks_a else r.picks_b end; end if;
  if selection is null or cardinality(selection)>need or
    (op='lock' and cardinality(selection)<>need) or
    array_position(selection,null) is not null or
    not selection <@ allowed or
    cardinality(selection)<>(select count(distinct n) from unnest(selection) n)
  then raise exception 'Invalid selection'; end if;
  if seat=1 then r.picks_a:=selection; r.locked_a:=op='lock';
  else r.picks_b:=selection; r.locked_b:=op='lock'; end if;

  if r.locked_a and r.locked_b then
   r.reveal:=jsonb_build_object('phase',r.phase,'a',r.picks_a,'b',r.picks_b);
   if r.phase='def' then
    r.defenders:=array[r.picks_a[1],r.picks_b[1]]; r.phase:='offer';
   elsif r.phase='offer' then
    r.offers_a:=r.picks_a; r.offers_b:=r.picks_b; r.phase:='accept';
   else
    add_matches:=jsonb_build_array(jsonb_build_array(r.defenders[1],r.picks_a[1]),jsonb_build_array(r.picks_b[1],r.defenders[2]));
    if cardinality(pool_a)=4 then
     add_matches:=add_matches||jsonb_build_array(
      jsonb_build_array((array_remove(r.offers_a,r.picks_b[1]))[1],(array(select n from unnest(pool_b) n where n<>r.defenders[2] and not n=any(r.offers_b)))[1]),
      jsonb_build_array((array(select n from unnest(pool_a) n where n<>r.defenders[1] and not n=any(r.offers_a)))[1],(array_remove(r.offers_b,r.picks_a[1]))[1]));
    end if;
    r.matches:=r.matches||add_matches;
    r.defenders:=null;r.offers_a:=null;r.offers_b:=null;
    r.phase:=case when jsonb_array_length(r.matches)=8 then 'done' else 'def' end;
   end if;
   r.step:=r.step+1;
   r.picks_a:='{}';r.picks_b:='{}';r.locked_a:=false;r.locked_b:=false;
  end if;
 elsif op not in ('create','join','read') then
  raise exception 'Invalid live action';
 end if;

 update tmt_live_test.rooms set joined=r.joined, seen_a=r.seen_a, seen_b=r.seen_b,
  step=r.step,phase=r.phase,picks_a=r.picks_a,picks_b=r.picks_b,locked_a=r.locked_a,locked_b=r.locked_b,
  defenders=r.defenders,offers_a=r.offers_a,offers_b=r.offers_b,matches=r.matches,reveal=r.reveal where id=r.id;

 response:=jsonb_build_object(
  'id',r.id,'seat',seat,'step',r.step,'phase',r.phase,'joined',r.joined,
  'present',coalesce((case when seat=1 then r.seen_b else r.seen_a end)>clock_timestamp()-interval '16 seconds',false),
  'selected',case when seat=1 then r.picks_a else r.picks_b end,
  'locked',case when seat=1 then r.locked_a else r.locked_b end,
  'otherLocked',case when seat=1 then r.locked_b else r.locked_a end,
  'defenders',r.defenders,'offersA',r.offers_a,'offersB',r.offers_b,'matches',r.matches,'reveal',r.reveal);
 if op='create' then response:=response||jsonb_build_object('token',r.token_a,'invite',r.invite); end if;
 if op='join' then response:=response||jsonb_build_object('token',r.token_b); end if;
 return response;
end;
$$;
revoke execute on function tmt_live_test.room(text,uuid,uuid,integer,integer[]) from public, anon, authenticated;
grant usage on schema tmt_live_test to anon;
grant execute on function tmt_live_test.room(text,uuid,uuid,integer,integer[]) to anon;
create function public.tmt_live_room_test(
 op text, room_id uuid default null, credential uuid default null,
 expected_step integer default null, selection integer[] default null
) returns jsonb language sql security invoker set search_path = '' as $$
 select tmt_live_test.room(op,room_id,credential,expected_step,selection);
$$;
revoke execute on function public.tmt_live_room_test(text,uuid,uuid,integer,integer[]) from public, anon, authenticated;
grant execute on function public.tmt_live_room_test(text,uuid,uuid,integer,integer[]) to anon;
notify pgrst,'reload schema';

alter table tmt_live_test.rooms
 add column demo_size integer not null default 8 check (demo_size in (6,8)),
 add column reveal_history jsonb not null default '[]'::jsonb;


alter table tmt_live_test.rooms
 add column create_attempt uuid,
 add column join_attempt uuid,
 add column joined_with_invite uuid;

CREATE OR REPLACE FUNCTION tmt_live_test.room_v2(op text, room_id uuid, credential uuid, expected_step integer, selection integer[], attempt uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 r tmt_live_test.rooms%rowtype;
 seat integer;
 used_a integer[];
 used_b integer[];
 pool_a integer[];
 pool_b integer[];
 allowed integer[];
 need integer;
 add_matches jsonb;
 response jsonb;
 requested_size integer;
 repeat_join boolean:=false;
begin
 if op in ('create','create6','join','join6') then
  requested_size:=case when op in ('create6','join6') then 6 else 8 end;
  if requested_size=6 then op:=left(op,-1); end if;
 end if;
 if op = 'create' then
  perform pg_catalog.pg_advisory_xact_lock(17121813);
  delete from tmt_live_test.rooms where expires < clock_timestamp();
  select * into r from tmt_live_test.rooms
   where attempt is not null and create_attempt=attempt and demo_size=requested_size for update;
  if not found then
   if (select count(*) from tmt_live_test.rooms) >= 100 then raise exception 'Live demo capacity'; end if;
   insert into tmt_live_test.rooms (demo_size,create_attempt) values (requested_size,attempt) returning * into r;
  end if;
  seat := 1;
 else
  select * into r from tmt_live_test.rooms where id = room_id and expires > clock_timestamp()
   and ((op = 'join' and demo_size = requested_size and (
        (credential = invite and (not joined or coalesce(seen_b <= clock_timestamp()-interval '16 seconds',true)))
        or (attempt is not null and join_attempt=attempt and joined_with_invite=credential)))
     or (op <> 'join' and (credential = token_a or (joined and credential = token_b)))) for update;
  if not found then raise exception 'Invalid or expired room access'; end if;
  seat := case when op <> 'join' and credential = r.token_a then 1 else 2 end;
  repeat_join:=coalesce(op='join' and attempt is not null and r.join_attempt=attempt and r.joined_with_invite=credential,false);
 end if;

 if op='renew' then
  if seat<>1 then raise exception 'Only the host can renew the invitation'; end if;
  r.invite:=gen_random_uuid();
 elsif op='join' and not repeat_join then
  r.joined:=true;
  r.joined_with_invite:=credential;
  r.join_attempt:=attempt;
  r.invite:=gen_random_uuid();
  r.token_b:=gen_random_uuid();
 end if;
 if seat = 1 then r.seen_a := case when op='leave' then '-infinity'::timestamptz else clock_timestamp() end;
 else r.seen_b := case when op='leave' then '-infinity'::timestamptz else clock_timestamp() end; end if;

 if op in ('select','lock') then
  if not r.joined or r.phase = 'done' or expected_step is distinct from r.step then raise exception 'Pairing step changed'; end if;
  if (seat = 1 and r.locked_a) or (seat = 2 and r.locked_b) then raise exception 'Choice already locked'; end if;
  select coalesce(array_agg((m->>0)::int),'{}'),coalesce(array_agg((m->>1)::int),'{}')
   into used_a,used_b from jsonb_array_elements(r.matches) m;
  pool_a := array(select n from generate_series(0,r.demo_size-1) n where not n = any(used_a));
  pool_b := array(select n from generate_series(0,r.demo_size-1) n where not n = any(used_b));
  allowed := case when seat=1 then pool_a else pool_b end;
  need := 1;
  if r.phase = 'offer' then
   allowed := array_remove(allowed,r.defenders[seat]); need := 2;
  elsif r.phase = 'accept' then
   allowed := case when seat=1 then r.offers_b else r.offers_a end;
  end if;
  if op = 'lock' then
   if selection is not null and selection is distinct from (case when seat=1 then r.picks_a else r.picks_b end) then
    raise exception 'Pairing selection changed';
   end if;
   selection := case when seat=1 then r.picks_a else r.picks_b end;
  end if;
  if selection is null or cardinality(selection)>need or
    (op='lock' and cardinality(selection)<>need) or
    array_position(selection,null) is not null or
    not selection <@ allowed or
    cardinality(selection)<>(select count(distinct n) from unnest(selection) n)
  then raise exception 'Invalid selection'; end if;
  if seat=1 then r.picks_a:=selection; r.locked_a:=op='lock';
  else r.picks_b:=selection; r.locked_b:=op='lock'; end if;

  if r.locked_a and r.locked_b then
   r.reveal:=jsonb_build_object('phase',r.phase,'a',r.picks_a,'b',r.picks_b);
   if r.phase='def' then
    r.defenders:=array[r.picks_a[1],r.picks_b[1]]; r.phase:='offer';
   elsif r.phase='offer' then
    r.offers_a:=r.picks_a; r.offers_b:=r.picks_b; r.phase:='accept';
   else
    add_matches:=jsonb_build_array(jsonb_build_array(r.defenders[1],r.picks_a[1]),jsonb_build_array(r.picks_b[1],r.defenders[2]));
    if cardinality(pool_a)=4 then
     add_matches:=add_matches||jsonb_build_array(
      jsonb_build_array((array_remove(r.offers_a,r.picks_b[1]))[1],(array(select n from unnest(pool_b) n where n<>r.defenders[2] and not n=any(r.offers_b)))[1]),
      jsonb_build_array((array(select n from unnest(pool_a) n where n<>r.defenders[1] and not n=any(r.offers_a)))[1],(array_remove(r.offers_b,r.picks_a[1]))[1]));
    end if;
    r.matches:=r.matches||add_matches;
    r.defenders:=null;r.offers_a:=null;r.offers_b:=null;
    r.phase:=case when jsonb_array_length(r.matches)=r.demo_size then 'done' else 'def' end;
   end if;
   r.step:=r.step+1;
   r.reveal_history:=r.reveal_history||jsonb_build_array(
    jsonb_build_object('step',r.step,'reveal',r.reveal,
     'matches',coalesce(add_matches,'[]'::jsonb)));
   r.picks_a:='{}';r.picks_b:='{}';r.locked_a:=false;r.locked_b:=false;
  end if;
 elsif op not in ('create','join','read','leave','renew') then
  raise exception 'Invalid live action';
 end if;

 if r.phase<>'done' and r.expires<clock_timestamp()+interval '115 minutes' then
  r.expires:=clock_timestamp()+interval '2 hours';
 end if;
 update tmt_live_test.rooms set joined=r.joined, invite=r.invite, token_b=r.token_b, seen_a=r.seen_a, seen_b=r.seen_b,
  expires=r.expires,join_attempt=r.join_attempt,joined_with_invite=r.joined_with_invite,
  step=r.step,phase=r.phase,picks_a=r.picks_a,picks_b=r.picks_b,locked_a=r.locked_a,locked_b=r.locked_b,
  defenders=r.defenders,offers_a=r.offers_a,offers_b=r.offers_b,matches=r.matches,reveal=r.reveal,reveal_history=r.reveal_history where id=r.id;

 response:=jsonb_build_object(
  'id',r.id,'seat',seat,'size',r.demo_size,'step',r.step,'phase',r.phase,'joined',r.joined,'expiresAt',r.expires,
  'present',coalesce((case when seat=1 then r.seen_b else r.seen_a end)>clock_timestamp()-interval '16 seconds',false),
  'selected',case when seat=1 then r.picks_a else r.picks_b end,
  'guest',seat=2,
  'otherPlaced',case when r.phase in ('def','offer') then cardinality(case when seat=1 then r.picks_b else r.picks_a end) else 0 end,
  'locked',case when seat=1 then r.locked_a else r.locked_b end,
  'otherLocked',case when seat=1 then r.locked_b else r.locked_a end,
  'defenders',r.defenders,'offersA',r.offers_a,'offersB',r.offers_b,'matches',r.matches,'reveal',r.reveal,'revealHistory',r.reveal_history);
 if op='create' then response:=response||jsonb_build_object('token',r.token_a); end if;
 if op='join' then response:=response||jsonb_build_object('token',r.token_b); end if;
 if seat=1 then response:=response||jsonb_build_object('invite',r.invite); end if;
 return response;
end;
$function$;

revoke execute on function tmt_live_test.room_v2(text,uuid,uuid,integer,integer[],uuid) from public, anon, authenticated;
grant execute on function tmt_live_test.room_v2(text,uuid,uuid,integer,integer[],uuid) to anon;

create or replace function tmt_live_test.room(
 op text, room_id uuid default null, credential uuid default null,
 expected_step integer default null, selection integer[] default null
) returns jsonb language sql security definer set search_path = '' as $$
 select tmt_live_test.room_v2(op,room_id,credential,expected_step,selection,null);
$$;

create function public.tmt_live_room_test_v2(
 op text, room_id uuid, credential uuid, expected_step integer, selection integer[], attempt uuid
) returns jsonb language sql security invoker set search_path = '' as $$
 select tmt_live_test.room_v2(op,room_id,credential,expected_step,selection,attempt);
$$;
revoke execute on function public.tmt_live_room_test_v2(text,uuid,uuid,integer,integer[],uuid) from public, anon, authenticated;
grant execute on function public.tmt_live_room_test_v2(text,uuid,uuid,integer,integer[],uuid) to anon;
notify pgrst,'reload schema';
commit;
