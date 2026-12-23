-- Every rule of the game lives here. The browser can only call the functions at the end of this
-- file: it cannot read or change a table directly, so nobody can edit credits or results.

-- 1. Tables ---------------------------------------------------------------------------------------

do $$ declare p record; begin
  for p in select tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

update public.profiles set credits = 500 where credits is distinct from 500;
alter table public.profiles alter column credits set not null, add constraint credits_not_negative check (credits >= 0);

alter table public.lobbies
  add column team_size integer not null default 1,
  add column winning_team integer,
  add column starts_at timestamptz not null default now(),
  add column rules text not null default '',
  add column finished_at timestamptz;
alter table public.lobby_players add column team integer not null default 1;
-- Older matches had no sides: everyone played alone.
update public.lobby_players p set team = n.team from (select lobby_id, user_id, row_number() over (partition by lobby_id order by joined_at, user_id) as team from public.lobby_players) n
  where n.lobby_id = p.lobby_id and n.user_id = p.user_id;
update public.lobbies l set finished_at = l.created_at, winning_team = (select team from public.lobby_players p where p.lobby_id = l.id and p.user_id = l.winner_id) where status = 'completed';
-- Matches from before this version never took any credits, so they are closed without a refund.
update public.lobbies set status = 'cancelled' where status in ('open', 'in_progress');

alter table public.tournaments
  drop constraint tournaments_status_check,
  add column rules text not null default '',
  add column finished_at timestamptz;
update public.tournaments set status = 'cancelled' where status in ('upcoming', 'live');
alter table public.tournaments
  add constraint tournaments_status_check check (status in ('upcoming', 'live', 'completed', 'cancelled'));

create table public.credit_entries (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  kind text not null check (kind in ('welcome', 'top_up', 'stake', 'refund', 'win', 'entry', 'prize_fund', 'prize')),
  lobby_id uuid references public.lobbies(id) on delete set null,
  tournament_id uuid references public.tournaments(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.credit_entries (user_id, id desc);
insert into public.credit_entries (user_id, amount, kind) select id, 500, 'welcome' from public.profiles;

-- One vote per side. winning_team 0 means "call it off".
create table public.match_votes (
  lobby_id uuid not null references public.lobbies(id) on delete cascade,
  team integer not null,
  winning_team integer not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (lobby_id, team)
);

create table public.match_messages (
  id bigint generated always as identity primary key,
  lobby_id uuid not null references public.lobbies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index on public.match_messages (lobby_id, id);

create table public.tournament_games (
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  round integer not null,
  slot integer not null,
  player1 uuid references public.profiles(id) on delete set null,
  player2 uuid references public.profiles(id) on delete set null,
  vote1 uuid,
  vote2 uuid,
  winner uuid references public.profiles(id) on delete set null,
  primary key (tournament_id, round, slot)
);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null,
  path text not null,
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, id desc);
create index on public.lobbies (status, starts_at);
create index on public.lobby_players (user_id);

alter table public.credit_entries enable row level security;
alter table public.match_votes enable row level security;
alter table public.match_messages enable row level security;
alter table public.tournament_games enable row level security;
alter table public.notifications enable row level security;
revoke all on all tables in schema public from anon, authenticated;

-- 2. Internal helpers -----------------------------------------------------------------------------

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email !~* '@([a-z0-9-]+\.)+(edu|edu\.[a-z]{2}|ac\.[a-z]{2})$' then
    raise exception 'Use your college email address, such as one ending in .edu, .edu.in or .ac.in';
  end if;
  insert into public.profiles (id, email, name, college) values (
    new.id, new.email,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)), 40),
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'college'), ''), split_part(new.email, '@', 2)), 60));
  insert into public.credit_entries (user_id, amount, kind) values (new.id, 500, 'welcome');
  return new;
end $$;

create function public.current_player() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null or not exists (select 1 from public.profiles where id = me) then raise exception 'Log in first'; end if;
  return me;
end $$;

-- Credits that are in a pot right now and may still come back.
create function public.held_credits(player uuid) returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce((select sum(l.bid_amount) from public.lobbies l join public.lobby_players p on p.lobby_id = l.id where p.user_id = player and l.status in ('open', 'in_progress')), 0)
    + coalesce((select sum(t.entry_fee) from public.tournaments t join public.tournament_participants p on p.tournament_id = t.id where p.user_id = player and t.status in ('upcoming', 'live')), 0)
    + coalesce((select sum(t.prize_pool) from public.tournaments t where t.host_id = player and t.status in ('upcoming', 'live')), 0);
$$;

-- The only place where a balance changes. The table's check stops it going below zero.
create function public.move_credits(player uuid, change integer, reason text, lobby uuid default null, tournament uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if change = 0 then return; end if;
  update public.profiles set credits = credits + change where id = player and credits + change >= 0;
  if not found then raise exception 'You do not have enough credits'; end if;
  insert into public.credit_entries (user_id, amount, kind, lobby_id, tournament_id) values (player, change, reason, lobby, tournament);
end $$;

create function public.notify_player(player uuid, text_ text, path_ text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, message, path) values (player, text_, path_);
$$;

create function public.clean_text(value text, longest integer, label text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  value := trim(regexp_replace(coalesce(value, ''), '[ \t]+', ' ', 'g'));
  if char_length(value) > longest then raise exception '% can have at most % characters', label, longest; end if;
  return value;
end $$;

create function public.check_game(value text) returns void language plpgsql immutable set search_path = '' as $$
begin
  if value is null or value not in ('Chess', 'Table Tennis', 'Carrom', 'FIFA / EA FC', 'Valorant', 'BGMI / PUBG Mobile', 'Super Smash Bros', 'Mario Kart', 'Custom')
  then raise exception 'Choose a game from the list'; end if;
end $$;

create function public.call_off_match(match uuid, why text) returns void language plpgsql security definer set search_path = '' as $$
declare m public.lobbies; p record;
begin
  select * into m from public.lobbies where id = match;
  update public.lobbies set status = 'cancelled', finished_at = now() where id = match;
  for p in select user_id from public.lobby_players where lobby_id = match order by user_id loop
    perform public.move_credits(p.user_id, m.bid_amount, 'refund', match);
    perform public.notify_player(p.user_id, format('"%s" was called off: %s', m.title, why), '/matches/' || match);
  end loop;
end $$;

create function public.finish_match(match uuid, team_ integer) returns void language plpgsql security definer set search_path = '' as $$
declare m public.lobbies; p record; prize integer;
begin
  select * into m from public.lobbies where id = match;
  prize := m.bid_amount * m.max_players / m.team_size;
  update public.lobbies set status = 'completed', winning_team = team_, finished_at = now(),
    winner_id = (select user_id from public.lobby_players where lobby_id = match and team = team_ order by joined_at limit 1)
  where id = match;
  for p in select user_id, team from public.lobby_players where lobby_id = match order by user_id loop
    update public.profiles set matches_played = matches_played + 1,
      matches_won = matches_won + (p.team = team_)::integer where id = p.user_id;
    if p.team = team_ then perform public.move_credits(p.user_id, prize, 'win', match); end if;
    perform public.notify_player(p.user_id, case when p.team = team_
      then format('You won "%s"', m.title) else format('You lost "%s"', m.title) end, '/matches/' || match);
  end loop;
end $$;

create function public.call_off_tournament(cup uuid, why text) returns void language plpgsql security definer set search_path = '' as $$
declare t public.tournaments; p record;
begin
  select * into t from public.tournaments where id = cup;
  update public.tournaments set status = 'cancelled', finished_at = now() where id = cup;
  for p in select user_id from public.tournament_participants where tournament_id = cup order by user_id loop
    perform public.move_credits(p.user_id, t.entry_fee, 'refund', null, cup);
    perform public.notify_player(p.user_id, format('"%s" was called off: %s', t.title, why), '/tournaments/' || cup);
  end loop;
  perform public.move_credits(t.host_id, t.prize_pool, 'refund', null, cup);
end $$;

-- Closes what players left hanging, so credits are never stuck. When the others stay silent for two
-- days, the answer given so far counts. A free-for-all needs at least two equal answers for that.
create function public.close_overdue() returns void language plpgsql security definer set search_path = '' as $$
declare m record;
begin
  for m in select id from public.lobbies where status = 'open' and starts_at < now() - interval '1 day' for update skip locked loop
    perform public.call_off_match(m.id, 'not enough players joined');
  end loop;
  for m in
    select l.id, min(v.winning_team) as pick, count(distinct v.winning_team) as picks, count(v.team) as votes,
      l.max_players / l.team_size as sides, min(v.created_at) as first_vote, l.starts_at
    from public.lobbies l left join public.match_votes v on v.lobby_id = l.id
    where l.id in (select id from public.lobbies where status = 'in_progress' and starts_at < now() - interval '2 days' for update skip locked)
    group by l.id
  loop
    if m.picks = 1 and (m.sides = 2 or m.votes > 1) and m.first_vote < now() - interval '2 days' then
      if m.pick = 0 then perform public.call_off_match(m.id, 'one side asked to stop and nobody objected');
      else perform public.finish_match(m.id, m.pick); end if;
    elsif m.starts_at < now() - interval '7 days' then perform public.call_off_match(m.id, 'the players did not agree on a result');
    end if;
  end loop;
  for m in select id from public.tournaments where (status = 'upcoming' and start_date < now() - interval '2 days')
      or (status = 'live' and start_date < now() - interval '30 days') for update skip locked loop
    perform public.call_off_tournament(m.id, 'it was not finished in time');
  end loop;
end $$;

create function public.advance_winner(cup uuid, round_ integer, slot_ integer, player uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.tournaments; rounds integer; pot integer; p record;
begin
  update public.tournament_games set winner = player where tournament_id = cup and round = round_ and slot = slot_;
  select max(round) into rounds from public.tournament_games where tournament_id = cup;
  if round_ < rounds then
    update public.tournament_games set
      player1 = case when slot_ % 2 = 1 then player else player1 end,
      player2 = case when slot_ % 2 = 0 then player else player2 end
    where tournament_id = cup and round = round_ + 1 and slot = (slot_ + 1) / 2;
    return;
  end if;
  select * into t from public.tournaments where id = cup;
  select t.prize_pool + t.entry_fee * count(*) into pot from public.tournament_participants where tournament_id = cup;
  update public.tournaments set status = 'completed', winner_id = player, finished_at = now() where id = cup;
  for p in select user_id from public.tournament_participants where tournament_id = cup order by user_id loop
    update public.profiles set tournaments_played = tournaments_played + 1,
      tournaments_won = tournaments_won + (p.user_id = player)::integer where id = p.user_id;
    perform public.notify_player(p.user_id, case when p.user_id = player then format('You won the tournament "%s"', t.title)
      else format('"%s" has a champion', t.title) end, '/tournaments/' || cup);
  end loop;
  perform public.move_credits(player, pot, 'prize', null, cup);
end $$;

create function public.player_card(player uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'name', name, 'college', college) from public.profiles where id = player;
$$;

create function public.match_card(m public.lobbies) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'title', m.title, 'game', m.game, 'stake', m.bid_amount, 'size', m.max_players,
    'teamSize', m.team_size, 'status', m.status, 'startsAt', m.starts_at, 'finishedAt', m.finished_at, 'winningTeam', m.winning_team,
    'host', public.player_card(m.host_id),
    'players', coalesce((select jsonb_agg(public.player_card(p.user_id) || jsonb_build_object('team', p.team) order by p.team, p.joined_at)
      from public.lobby_players p where p.lobby_id = m.id), '[]'));
$$;

create function public.tournament_card(t public.tournaments) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'title', t.title, 'game', t.game, 'fee', t.entry_fee, 'prize', t.prize_pool,
    'size', t.max_participants, 'status', t.status, 'startsAt', t.start_date, 'host', public.player_card(t.host_id),
    'winner', public.player_card(t.winner_id),
    'players', coalesce((select jsonb_agg(public.player_card(p.user_id) order by p.registered_at)
      from public.tournament_participants p where p.tournament_id = t.id), '[]'));
$$;

-- 3. What the app can call ------------------------------------------------------------------------

create function public.get_me() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  return (select jsonb_build_object('id', id, 'name', name, 'college', college, 'email', email, 'credits', credits,
    'played', matches_played, 'won', matches_won, 'cups', tournaments_won, 'joinedAt', created_at,
    'canTopUp', credits + public.held_credits(me) < 100 and not exists (select 1 from public.credit_entries e
      where e.user_id = me and e.kind = 'top_up' and e.created_at > now() - interval '1 day'),
    'unseen', (select count(*) from public.notifications n where n.user_id = me and not n.seen))
    from public.profiles where id = me);
end $$;

create function public.update_profile(new_name text, new_college text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  new_name := public.clean_text(new_name, 40, 'Your name');
  new_college := public.clean_text(new_college, 60, 'College');
  if char_length(new_name) < 2 or char_length(new_college) < 2 then raise exception 'Enter your name and college'; end if;
  update public.profiles set name = new_name, college = new_college where id = me;
end $$;

create function public.claim_top_up() returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); balance integer;
begin
  select credits into balance from public.profiles where id = me for update;
  if balance + public.held_credits(me) >= 100 then raise exception 'Top-ups are for players with fewer than 100 credits, counting those in open matches'; end if;
  if exists (select 1 from public.credit_entries where user_id = me and kind = 'top_up' and created_at > now() - interval '1 day') then
    raise exception 'You can top up once a day';
  end if;
  perform public.move_credits(me, 100, 'top_up');
end $$;

create function public.list_matches() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  perform public.close_overdue();
  return coalesce((select jsonb_agg(public.match_card(l) order by l.starts_at) from public.lobbies l
    where l.status = 'open' or (l.status = 'in_progress' and exists
      (select 1 from public.lobby_players p where p.lobby_id = l.id and p.user_id = me))), '[]');
end $$;

create function public.get_match(match uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); m public.lobbies; mine integer;
begin
  select * into m from public.lobbies where id = match;
  if not found then return null; end if;
  select team into mine from public.lobby_players where lobby_id = match and user_id = me;
  return public.match_card(m) || jsonb_build_object('rules', m.rules, 'myTeam', mine)
    || case when mine is null then '{}' else jsonb_build_object(
      'votes', coalesce((select jsonb_agg(jsonb_build_object('team', team, 'pick', winning_team)) from public.match_votes where lobby_id = match), '[]'),
      'messages', coalesce((select jsonb_agg(x order by (x->>'id')::bigint) from (select jsonb_build_object('id', c.id, 'body', c.body, 'at', c.created_at,
        'player', public.player_card(c.user_id)) as x from public.match_messages c where c.lobby_id = match order by c.id desc limit 100) latest), '[]')) end;
end $$;

create function public.create_match(title text, game text, format text, players integer, stake integer, starts_at timestamptz, rules text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); made uuid; side integer := 1;
begin
  perform public.check_game(game);
  if format = '1v1' then players := 2;
  elsif format = '2v2' then players := 4; side := 2;
  elsif format = '4v4' then players := 8; side := 4;
  elsif format is distinct from 'ffa' or players is null or players not between 3 and 8 then raise exception 'Choose a format, with 3 to 8 players for free-for-all';
  end if;
  title := public.clean_text(title, 60, 'The title');
  if char_length(title) < 3 then raise exception 'Give the match a title of at least 3 characters'; end if;
  if stake is null or stake not between 0 and 500 then raise exception 'The stake must be between 0 and 500 credits'; end if;
  if starts_at is null or starts_at < now() - interval '5 minutes' or starts_at > now() + interval '60 days' then
    raise exception 'Choose a start time within the next 60 days';
  end if;
  if (select count(*) from public.lobbies l where l.host_id = me and l.status = 'open') >= 5 then
    raise exception 'You already have 5 open matches. Fill or cancel one first';
  end if;
  insert into public.lobbies (title, game, host_id, bid_amount, max_players, team_size, starts_at, rules)
  values (title, game, me, stake, players, side, starts_at, public.clean_text(rules, 500, 'The rules')) returning id into made;
  insert into public.lobby_players (lobby_id, user_id, team) values (made, me, 1);
  perform public.move_credits(me, -stake, 'stake', made);
  return made;
end $$;

create function public.join_match(match uuid, side integer default null) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); m public.lobbies; joined integer; p record; my_name text;
begin
  select * into m from public.lobbies where id = match for update;
  if not found then raise exception 'This match no longer exists'; end if;
  if exists (select 1 from public.lobby_players where lobby_id = match and user_id = me) then raise exception 'You are already in this match'; end if;
  if m.status <> 'open' then raise exception 'This match is no longer open'; end if;
  if side is null then
    select n into side from generate_series(1, m.max_players / m.team_size) n
    order by (select count(*) from public.lobby_players where lobby_id = match and team = n), n limit 1;
  end if;
  if side not between 1 and m.max_players / m.team_size
    or (select count(*) from public.lobby_players where lobby_id = match and team = side) >= m.team_size then
    raise exception 'That side is full';
  end if;
  perform public.move_credits(me, -m.bid_amount, 'stake', match);
  insert into public.lobby_players (lobby_id, user_id, team) values (match, me, side);
  select count(*) into joined from public.lobby_players where lobby_id = match;
  select name into my_name from public.profiles where id = me;
  if joined = m.max_players then update public.lobbies set status = 'in_progress' where id = match; end if;
  for p in select user_id from public.lobby_players where lobby_id = match and user_id <> me loop
    perform public.notify_player(p.user_id, case when joined = m.max_players
      then format('"%s" is full. Agree on the details in the match chat', m.title)
      else format('%s joined "%s"', my_name, m.title) end, '/matches/' || match);
  end loop;
end $$;

create function public.leave_match(match uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); m public.lobbies;
begin
  select * into m from public.lobbies where id = match for update;
  if m.status is distinct from 'open' then raise exception 'You can only leave before the match is full'; end if;
  if m.host_id = me then
    perform public.call_off_match(match, 'the host cancelled it');
    return;
  end if;
  delete from public.lobby_players where lobby_id = match and user_id = me;
  if not found then raise exception 'You are not in this match'; end if;
  perform public.move_credits(me, m.bid_amount, 'refund', match);
  perform public.notify_player(m.host_id, format('%s left "%s"', (select name from public.profiles where id = me), m.title), '/matches/' || match);
end $$;

-- A result counts when more than half of the sides agree on it. In a two-sided match that is both.
create function public.vote_result(match uuid, pick integer) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); m public.lobbies; mine integer; sides integer; agreed integer; p record;
begin
  select * into m from public.lobbies where id = match for update;
  select team into mine from public.lobby_players where lobby_id = match and user_id = me;
  if mine is null then raise exception 'You are not in this match'; end if;
  if m.status <> 'in_progress' then raise exception 'This match is not being played'; end if;
  sides := m.max_players / m.team_size;
  if pick is null or pick not between 0 and sides then raise exception 'Choose who won'; end if;
  insert into public.match_votes (lobby_id, team, winning_team, user_id) values (match, mine, pick, me)
  on conflict (lobby_id, team) do update set winning_team = excluded.winning_team, user_id = excluded.user_id, created_at = now();
  select count(*) into agreed from public.match_votes where lobby_id = match and winning_team = pick;
  if agreed * 2 > sides then
    if pick = 0 then perform public.call_off_match(match, 'the players agreed to stop');
    else perform public.finish_match(match, pick); end if;
    return;
  end if;
  for p in select user_id from public.lobby_players where lobby_id = match and team <> mine
      and team not in (select team from public.match_votes where lobby_id = match and winning_team = pick) loop
    perform public.notify_player(p.user_id, format('A result was entered for "%s". Do you agree?', m.title), '/matches/' || match);
  end loop;
end $$;

create function public.send_message(match uuid, body text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  if not exists (select 1 from public.lobby_players where lobby_id = match and user_id = me) then raise exception 'Only players can write here'; end if;
  body := public.clean_text(body, 300, 'A message');
  if body = '' then raise exception 'Write a message first'; end if;
  if (select count(*) from public.match_messages c where c.user_id = me and c.created_at > now() - interval '1 minute') >= 15 then
    raise exception 'You are sending messages too quickly';
  end if;
  insert into public.match_messages (lobby_id, user_id, body) values (match, me, body);
end $$;

create function public.list_tournaments() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.current_player();
  perform public.close_overdue();
  return coalesce((select jsonb_agg(public.tournament_card(t) order by array_position(array['live', 'upcoming', 'completed'], t.status), t.start_date)
    from (select * from public.tournaments where status <> 'cancelled' order by created_at desc limit 60) t), '[]');
end $$;

create function public.get_tournament(cup uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.tournaments;
begin
  perform public.current_player();
  select * into t from public.tournaments where id = cup;
  if not found then return null; end if;
  return public.tournament_card(t) || jsonb_build_object('rules', t.rules, 'games', coalesce((select jsonb_agg(jsonb_build_object(
    'round', round, 'slot', slot, 'player1', public.player_card(player1), 'player2', public.player_card(player2),
    'vote1', vote1, 'vote2', vote2, 'winner', winner) order by round, slot) from public.tournament_games where tournament_id = cup), '[]'));
end $$;

create function public.create_tournament(title text, game text, size integer, fee integer, prize integer, starts_at timestamptz, rules text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); made uuid;
begin
  perform public.check_game(game);
  title := public.clean_text(title, 60, 'The title');
  if char_length(title) < 3 then raise exception 'Give the tournament a title of at least 3 characters'; end if;
  if size is null or size not in (4, 8, 16) then raise exception 'A tournament has 4, 8 or 16 places'; end if;
  if fee is null or fee not between 0 and 500 then raise exception 'The entry fee must be between 0 and 500 credits'; end if;
  if prize is null or prize not between 0 and 5000 then raise exception 'The added prize must be between 0 and 5,000 credits'; end if;
  if starts_at is null or starts_at < now() or starts_at > now() + interval '60 days' then
    raise exception 'Choose a start time within the next 60 days';
  end if;
  if (select count(*) from public.tournaments t where t.host_id = me and t.status in ('upcoming', 'live')) >= 3 then
    raise exception 'You are already running 3 tournaments';
  end if;
  insert into public.tournaments (title, game, format, entry_fee, prize_pool, max_participants, start_date, host_id, rules)
  values (title, game, 'single-elim', fee, prize, size, starts_at, me, public.clean_text(rules, 500, 'The rules')) returning id into made;
  perform public.move_credits(me, -prize, 'prize_fund', null, made);
  return made;
end $$;

create function public.join_tournament(cup uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); t public.tournaments;
begin
  select * into t from public.tournaments where id = cup for update;
  if t.status is distinct from 'upcoming' then raise exception 'Sign-up is closed'; end if;
  if t.host_id = me then raise exception 'The host settles disputes, so the host cannot play'; end if;
  if exists (select 1 from public.tournament_participants where tournament_id = cup and user_id = me) then raise exception 'You are already signed up'; end if;
  if (select count(*) from public.tournament_participants where tournament_id = cup) >= t.max_participants then raise exception 'This tournament is full'; end if;
  perform public.move_credits(me, -t.entry_fee, 'entry', null, cup);
  insert into public.tournament_participants (tournament_id, user_id) values (cup, me);
  perform public.notify_player(t.host_id, format('%s signed up for "%s"', (select name from public.profiles where id = me), t.title), '/tournaments/' || cup);
end $$;

create function public.leave_tournament(cup uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); t public.tournaments;
begin
  select * into t from public.tournaments where id = cup for update;
  if t.status is distinct from 'upcoming' then raise exception 'The tournament has already started'; end if;
  if t.host_id = me then
    perform public.call_off_tournament(cup, 'the host cancelled it');
    return;
  end if;
  delete from public.tournament_participants where tournament_id = cup and user_id = me;
  if not found then raise exception 'You are not signed up'; end if;
  perform public.move_credits(me, t.entry_fee, 'refund', null, cup);
end $$;

-- Draws a random bracket. With an uneven number of players, some go straight to round two.
create function public.start_tournament(cup uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); t public.tournaments; players uuid[]; places integer := 2; rounds integer := 1; i integer;
begin
  select * into t from public.tournaments where id = cup for update;
  if t.host_id is distinct from me then raise exception 'Only the host can start the tournament'; end if;
  if t.status <> 'upcoming' then raise exception 'The tournament has already started'; end if;
  select array_agg(user_id order by random()) into players from public.tournament_participants where tournament_id = cup;
  if coalesce(cardinality(players), 0) < 2 then raise exception 'At least 2 players must sign up first'; end if;
  while places < cardinality(players) loop places := places * 2; rounds := rounds + 1; end loop;
  update public.tournaments set status = 'live', start_date = least(start_date, now()) where id = cup;
  insert into public.tournament_games (tournament_id, round, slot)
    select cup, r, s from generate_series(1, rounds) r, generate_series(1, places / (2 ^ r)::integer) s;
  for i in 1 .. places / 2 loop
    update public.tournament_games set player1 = players[i], player2 = players[places + 1 - i] where tournament_id = cup and round = 1 and slot = i;
    if players[places + 1 - i] is null then perform public.advance_winner(cup, 1, i, players[i]); end if;
  end loop;
  for i in 1 .. cardinality(players) loop
    perform public.notify_player(players[i], format('"%s" has started. See who you play', t.title), '/tournaments/' || cup);
  end loop;
end $$;

-- Both players must name the same winner. The host can decide when they disagree or do not show up.
create function public.report_game(cup uuid, round_ integer, slot_ integer, winner_ uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); t public.tournaments; g public.tournament_games; other uuid;
begin
  select * into t from public.tournaments where id = cup for update;
  select * into g from public.tournament_games where tournament_id = cup and round = round_ and slot = slot_;
  if t.status is distinct from 'live' or g.player1 is null or g.player2 is null or g.winner is not null then raise exception 'This game is not being played'; end if;
  if winner_ is null or winner_ not in (g.player1, g.player2) then raise exception 'Choose who won'; end if;
  if me = t.host_id then perform public.advance_winner(cup, round_, slot_, winner_); return; end if;
  if me = g.player1 then g.vote1 := winner_; other := g.player2;
  elsif me = g.player2 then g.vote2 := winner_; other := g.player1;
  else raise exception 'Only the two players or the host can enter this result'; end if;
  update public.tournament_games set vote1 = g.vote1, vote2 = g.vote2 where tournament_id = cup and round = round_ and slot = slot_;
  if g.vote1 = g.vote2 then perform public.advance_winner(cup, round_, slot_, winner_);
  elsif g.vote1 is not null and g.vote2 is not null then
    perform public.notify_player(t.host_id, format('Two players disagree in "%s". Please decide', t.title), '/tournaments/' || cup);
  else perform public.notify_player(other, format('A result was entered in "%s". Do you agree?', t.title), '/tournaments/' || cup); end if;
end $$;

create function public.leaderboard(only_game text default null, days integer default null, my_college boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  return coalesce((select jsonb_agg(row_ order by (row_->>'won')::integer desc, (row_->>'played')::integer, row_->>'name') from (
    select public.player_card(p.user_id) || jsonb_build_object('played', count(*), 'won', count(*) filter (where p.team = l.winning_team)) as row_
    from public.lobby_players p join public.lobbies l on l.id = p.lobby_id join public.profiles f on f.id = p.user_id
    where l.status = 'completed' and (only_game is null or l.game = only_game)
      and (days is null or l.finished_at > now() - make_interval(days => days))
      and (not my_college or lower(f.college) = (select lower(college) from public.profiles where id = me))
    group by p.user_id order by count(*) filter (where p.team = l.winning_team) desc, count(*) limit 100) best), '[]');
end $$;

create function public.my_wallet() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  return coalesce((select jsonb_agg(x order by (x->>'id')::bigint desc) from (
    select jsonb_build_object('id', e.id, 'amount', e.amount, 'kind', e.kind, 'at', e.created_at, 'title', coalesce(l.title, t.title),
      'path', case when l.id is not null then '/matches/' || l.id when t.id is not null then '/tournaments/' || t.id end) as x
    from public.credit_entries e left join public.lobbies l on l.id = e.lobby_id left join public.tournaments t on t.id = e.tournament_id
    where e.user_id = me order by e.id desc limit 200) recent), '[]');
end $$;

create function public.get_player(player uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.current_player();
  return (select public.player_card(player) || jsonb_build_object('played', matches_played, 'won', matches_won, 'cups', tournaments_won, 'joinedAt', created_at,
    'matches', coalesce((select jsonb_agg(public.match_card(l) order by l.finished_at desc) from (select l.* from public.lobbies l
      join public.lobby_players p on p.lobby_id = l.id where p.user_id = player and l.status = 'completed' order by l.finished_at desc limit 20) l), '[]'))
    from public.profiles where id = player);
end $$;

create function public.my_notifications() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); found_ jsonb;
begin
  select coalesce(jsonb_agg(x order by (x->>'id')::bigint desc), '[]') into found_ from (
    select jsonb_build_object('id', id, 'message', message, 'path', path, 'seen', seen, 'at', created_at) as x
    from public.notifications where user_id = me order by id desc limit 30) recent;
  update public.notifications set seen = true where user_id = me and not seen;
  return found_;
end $$;

-- Asked once a day by api/ping.mjs, because Supabase pauses free databases that nobody uses.
create function public.ping() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.profiles) $$;

-- 4. Who may call what ----------------------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
grant execute on function
  public.get_me(), public.update_profile(text, text), public.claim_top_up(),
  public.list_matches(), public.get_match(uuid), public.create_match(text, text, text, integer, integer, timestamptz, text),
  public.join_match(uuid, integer), public.leave_match(uuid), public.vote_result(uuid, integer), public.send_message(uuid, text),
  public.list_tournaments(), public.get_tournament(uuid), public.create_tournament(text, text, integer, integer, integer, timestamptz, text),
  public.join_tournament(uuid), public.leave_tournament(uuid), public.start_tournament(uuid), public.report_game(uuid, integer, integer, uuid),
  public.leaderboard(text, integer, boolean), public.my_wallet(), public.get_player(uuid), public.my_notifications()
to authenticated;
grant execute on function public.ping() to anon;
