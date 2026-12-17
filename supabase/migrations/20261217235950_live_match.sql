begin;

create table tmt_live_test.match_rooms (
 tournament_id uuid not null,
 round_number integer not null,
 team_a uuid not null,
 team_b uuid not null,
 room_id uuid not null unique references tmt_live_test.rooms(id) on delete cascade,
 roster_a uuid[] not null,
 roster_b uuid[] not null,
 host_team uuid not null,
 guest_invite uuid not null default gen_random_uuid(),
 guest_attempt uuid,
 guest_token uuid,
 rival_authenticated boolean not null default false,
 primary key (tournament_id,round_number,team_a,team_b),
 check (team_a < team_b)
);
alter table tmt_live_test.match_rooms enable row level security;
revoke all on tmt_live_test.match_rooms from public, anon, authenticated;

create function public.tmt_live_match(
 op text, matchup_id uuid, room_id uuid, expected_step integer, selection integer[]
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 encounter public.t9a_matchups%rowtype;
 binding tmt_live_test.match_rooms%rowtype;
 room tmt_live_test.rooms%rowtype;
 a uuid[];
 b uuid[];
 team_first uuid;
 team_second uuid;
 actor_first boolean;
 response jsonb;
begin
 if auth.uid() is null or op is null or op not in ('create','read','select','lock','leave','renew') then
  raise exception 'Live match unavailable';
 end if;
 select m.* into encounter
 from public.t9a_matchups m
 join public.t9a_teams own on own.id=m.own_team_id and own.tournament_id=m.tournament_id
 join public.t9a_teams rival on rival.id=m.opponent_team_id and rival.tournament_id=m.tournament_id
 where m.id=matchup_id and m.own_team_id<>m.opponent_team_id
  and own.pairing_enabled is true
  and exists (select 1 from public.t9a_members member
   where member.team_id=m.own_team_id and member.user_id=auth.uid() and member.role='captain')
  ;
 if not found then raise exception 'Live match unavailable'; end if;

 team_first:=least(encounter.own_team_id,encounter.opponent_team_id);
 team_second:=greatest(encounter.own_team_id,encounter.opponent_team_id);
 actor_first:=encounter.own_team_id=team_first;
 if op='create' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
   encounter.tournament_id::text||':'||encounter.round_number||':'||team_first::text||':'||team_second::text,0));
 end if;
 select array(select p.id from public.t9a_players p where p.team_id=team_first order by p.id),
        array(select p.id from public.t9a_players p where p.team_id=team_second order by p.id)
 into a,b;
 if cardinality(a) not in (6,8) or cardinality(a)<>cardinality(b) then
  raise exception 'Live match format unavailable';
 end if;
 select mr.* into binding from tmt_live_test.match_rooms mr
 where mr.tournament_id=encounter.tournament_id and mr.round_number=encounter.round_number
  and mr.team_a=team_first and mr.team_b=team_second for update;
 if found then
  select r.* into room from tmt_live_test.rooms r where r.id=binding.room_id for update;
  if room.expires<=clock_timestamp() and op='create' then
   delete from tmt_live_test.match_rooms mr where mr.room_id=binding.room_id;
   binding:=null;
  end if;
 end if;
 if binding.room_id is null and op='create' then
  insert into tmt_live_test.rooms (demo_size,joined,seen_a,seen_b)
  values (cardinality(a),true,'-infinity'::timestamptz,null) returning * into room;
  insert into tmt_live_test.match_rooms
   (tournament_id,round_number,team_a,team_b,room_id,roster_a,roster_b,host_team)
   values (encounter.tournament_id,encounter.round_number,team_first,team_second,room.id,a,b,encounter.own_team_id)
  returning * into binding;
 end if;
 if binding.room_id is null or (op<>'create' and room_id is distinct from binding.room_id)
  or room.expires<=clock_timestamp() or binding.roster_a is distinct from a or binding.roster_b is distinct from b then
  raise exception 'Invalid or expired room access' using errcode='P0002';
 end if;

 if encounter.own_team_id<>binding.host_team and not binding.rival_authenticated then
  update tmt_live_test.match_rooms mr set rival_authenticated=true,guest_token=null,guest_attempt=null
   where mr.room_id=binding.room_id returning * into binding;
 end if;
 if op='renew' then
  if encounter.own_team_id<>binding.host_team or binding.rival_authenticated then
   raise exception 'Live match unavailable';
  end if;
  update tmt_live_test.match_rooms mr set guest_invite=gen_random_uuid(),guest_attempt=null
   where mr.room_id=binding.room_id returning * into binding;
 end if;
 response:=tmt_live_test.room_v2(case when op in ('create','renew') then 'read' else op end,room.id,
  case when actor_first then room.token_a else room.token_b end,expected_step,selection,null);
 return (response-'invite'-'token')||jsonb_build_object('guest',false,'real',true,
  'ownRoster',case when actor_first then a else b end,'awayRoster',case when actor_first then b else a end,
  'invite',case when encounter.own_team_id=binding.host_team and not binding.rival_authenticated and binding.guest_attempt is null
    then binding.guest_invite end,
  'canInvite',encounter.own_team_id=binding.host_team and not binding.rival_authenticated);
end;
$$;
revoke execute on function public.tmt_live_match(text,uuid,uuid,integer,integer[]) from public, anon, authenticated;
grant execute on function public.tmt_live_match(text,uuid,uuid,integer,integer[]) to authenticated;

create function public.tmt_live_match_guest(
 op text, room_id uuid, credential uuid, expected_step integer, selection integer[], attempt uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 binding tmt_live_test.match_rooms%rowtype;
 room tmt_live_test.rooms%rowtype;
 guest_first boolean;
 a jsonb;
 b jsonb;
 response jsonb;
begin
 if op is null or op not in ('join','read','select','lock','leave') then
  raise exception 'Invalid or expired room access' using errcode='P0002';
 end if;
 select mr.* into binding from tmt_live_test.match_rooms mr
 where mr.room_id=tmt_live_match_guest.room_id and not mr.rival_authenticated for update;
 if not found or credential is null or not (
  (op='join' and credential=binding.guest_invite and attempt is not null and
   (binding.guest_attempt is null or binding.guest_attempt=attempt))
  or (op<>'join' and binding.guest_token is not null and credential=binding.guest_token)
 ) then raise exception 'Invalid or expired room access' using errcode='P0002'; end if;

 select r.* into room from tmt_live_test.rooms r where r.id=binding.room_id for update;
 if not found or room.expires<=clock_timestamp() then raise exception 'Invalid or expired room access' using errcode='P0002'; end if;
 if binding.roster_a is distinct from array(select id from public.t9a_players where team_id=binding.team_a order by id)
   or binding.roster_b is distinct from array(select id from public.t9a_players where team_id=binding.team_b order by id)
 then raise exception 'Invalid or expired room access' using errcode='P0002'; end if;
 if op='join' and binding.guest_attempt is null then
  update tmt_live_test.match_rooms mr set guest_attempt=attempt,guest_token=gen_random_uuid()
   where mr.room_id=binding.room_id returning * into binding;
 end if;

 guest_first:=binding.host_team=binding.team_b;
 response:=tmt_live_test.room_v2(case when op='join' then 'read' else op end,room.id,
  case when guest_first then room.token_a else room.token_b end,expected_step,selection,null);
 if op='join' then
  select jsonb_agg(jsonb_build_object('id',p.id,'team_id',p.team_id,'name',p.name,'nickname',p.nickname,'faction',p.faction) order by p.id)
   into a from public.t9a_players p where p.id=any(binding.roster_a);
  select jsonb_agg(jsonb_build_object('id',p.id,'team_id',p.team_id,'name',p.name,'nickname',p.nickname,'faction',p.faction) order by p.id)
   into b from public.t9a_players p where p.id=any(binding.roster_b);
  response:=(response-'invite')||jsonb_build_object('token',binding.guest_token,
   'ownPlayers',case when guest_first then a else b end,'awayPlayers',case when guest_first then b else a end,
   'ownName',(select name from public.t9a_teams where id=case when guest_first then binding.team_a else binding.team_b end),
   'awayName',(select name from public.t9a_teams where id=case when guest_first then binding.team_b else binding.team_a end));
 end if;
 return (response-'invite')||jsonb_build_object('real',true,'guest',true);
end;
$$;
revoke execute on function public.tmt_live_match_guest(text,uuid,uuid,integer,integer[],uuid) from public, anon, authenticated;
grant execute on function public.tmt_live_match_guest(text,uuid,uuid,integer,integer[],uuid) to anon, authenticated;
create function public.tmt_live_match_location(room_id uuid)
returns uuid language sql stable security definer set search_path = '' as $$
 select m.id from tmt_live_test.match_rooms mr
 join tmt_live_test.rooms room on room.id=mr.room_id and room.expires>statement_timestamp()
 join public.t9a_matchups m on m.tournament_id=mr.tournament_id and m.round_number=mr.round_number
  and m.own_team_id in (mr.team_a,mr.team_b) and m.opponent_team_id in (mr.team_a,mr.team_b)
  and m.own_team_id<>m.opponent_team_id
 join public.t9a_members member on member.team_id=m.own_team_id
  and member.role='captain' and member.user_id=auth.uid()
 join public.t9a_teams team on team.id=m.own_team_id and team.pairing_enabled is true
 where mr.room_id=tmt_live_match_location.room_id
 order by (m.own_team_id=mr.host_team),m.id
 limit 1;
$$;
revoke execute on function public.tmt_live_match_location(uuid) from public, anon, authenticated;
grant execute on function public.tmt_live_match_location(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
