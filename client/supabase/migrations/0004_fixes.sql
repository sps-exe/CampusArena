-- Fixes for what was found by playing. Only functions change, no table does. Run after 0003.
-- Each one has a test in client/tests/fixes.test.js.

-- Characters that take no room must not make a name, a title or a message out of nothing.
create or replace function public.clean_text(value text, longest integer, label text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  value := regexp_replace(coalesce(value, ''), '[\u00AD\u115F\u1160\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2800\u3164\uFEFF\uFFA0]', '', 'g');
  value := trim(regexp_replace(value, '[ \t\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+', ' ', 'g'));
  if value ~ '^[\s\u200C\u200D]*$' then value := ''; end if; -- joiners alone are invisible too, inside words and emoji they stay
  if char_length(value) > longest then raise exception '% can have at most % characters', label, longest; end if;
  return value;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email !~* '@([a-z0-9-]+\.)+(edu|edu\.[a-z]{2}|ac\.[a-z]{2})$' then
    raise exception 'Use your college email address, such as one ending in .edu, .edu.in or .ac.in';
  end if;
  insert into public.profiles (id, email, name, college) values (
    new.id, new.email,
    left(coalesce(nullif(public.clean_text(new.raw_user_meta_data->>'name', 100000, 'Your name'), ''), split_part(new.email, '@', 1)), 40),
    left(coalesce(nullif(public.clean_text(new.raw_user_meta_data->>'college', 100000, 'College'), ''), split_part(new.email, '@', 2)), 60));
  insert into public.credit_entries (user_id, amount, kind) values (new.id, 500, 'welcome');
  return new;
end $$;

-- Nobody can win a game before it can have happened. Without this, an early "I won" was paid out when
-- the other player, who was still waiting for the day, stayed silent. Ten minutes early is fine.
create or replace function public.vote_result(match uuid, pick integer) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); m public.lobbies; mine integer; sides integer; agreed integer; p record;
begin
  select * into m from public.lobbies where id = match for update;
  select team into mine from public.lobby_players where lobby_id = match and user_id = me;
  if mine is null then raise exception 'You are not in this game'; end if;
  if m.status <> 'in_progress' then raise exception 'This game is not being played'; end if;
  sides := m.max_players / m.team_size;
  if pick is null or pick not between 0 and sides then raise exception 'Choose who won'; end if;
  if pick > 0 and m.starts_at > now() + interval '10 minutes' then raise exception 'You can say who won after the start time'; end if;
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

-- A game or cup whose time ran out cannot be joined, even before anyone opened a list.
create or replace function public.join_match(match uuid, side integer default null) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); m public.lobbies; joined integer; p record; my_name text;
begin
  select * into m from public.lobbies where id = match for update;
  if not found then raise exception 'This game no longer exists'; end if;
  if exists (select 1 from public.lobby_players where lobby_id = match and user_id = me) then raise exception 'You are already in this game'; end if;
  if m.status <> 'open' or m.starts_at < now() - interval '1 day' then raise exception 'This game is no longer open'; end if;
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
      then format('"%s" is full. Agree on the details in the game chat', m.title)
      else format('%s joined "%s"', my_name, m.title) end, '/matches/' || match);
  end loop;
end $$;

create or replace function public.join_tournament(cup uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); t public.tournaments;
begin
  select * into t from public.tournaments where id = cup for update;
  if t.status is distinct from 'upcoming' or t.start_date < now() - interval '2 days' then raise exception 'Sign-up is closed'; end if;
  if t.host_id = me then raise exception 'The host settles disputes, so the host cannot play'; end if;
  if exists (select 1 from public.tournament_participants where tournament_id = cup and user_id = me) then raise exception 'You are already signed up'; end if;
  if (select count(*) from public.tournament_participants where tournament_id = cup) >= t.max_participants then raise exception 'This cup is full'; end if;
  perform public.move_credits(me, -t.entry_fee, 'entry', null, cup);
  insert into public.tournament_participants (tournament_id, user_id) values (cup, me);
  perform public.notify_player(t.host_id, format('%s signed up for "%s"', (select name from public.profiles where id = me), t.title), '/tournaments/' || cup);
end $$;

-- The referee hears about it when someone leaves, as the starter of a game does.
create or replace function public.leave_tournament(cup uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); t public.tournaments;
begin
  select * into t from public.tournaments where id = cup for update;
  if t.status is distinct from 'upcoming' then raise exception 'The cup has already started'; end if;
  if t.host_id = me then
    perform public.call_off_tournament(cup, 'the host cancelled it');
    return;
  end if;
  delete from public.tournament_participants where tournament_id = cup and user_id = me;
  if not found then raise exception 'You are not signed up'; end if;
  perform public.move_credits(me, t.entry_fee, 'refund', null, cup);
  perform public.notify_player(t.host_id, format('%s left "%s"', (select name from public.profiles where id = me), t.title), '/tournaments/' || cup);
end $$;

-- Held coins come back on whichever page is opened first, not only on the Play and Cups pages.
create or replace function public.get_me() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  perform public.close_overdue();
  update public.profiles set last_seen = now() where id = me and (last_seen is null or last_seen < now() - interval '30 seconds');
  return (select jsonb_build_object('id', id, 'name', name, 'college', college, 'email', email, 'credits', credits,
    'played', matches_played, 'won', matches_won, 'cups', tournaments_won, 'joinedAt', created_at,
    'canTopUp', credits + public.held_credits(me) < 100 and not exists (select 1 from public.credit_entries e
      where e.user_id = me and e.kind = 'top_up' and e.created_at > now() - interval '1 day'),
    'unseen', (select count(*) from public.notifications n where n.user_id = me and not n.seen))
    from public.profiles where id = me);
end $$;

create or replace function public.get_match(match uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player(); m public.lobbies; mine integer;
begin
  perform public.close_overdue();
  select * into m from public.lobbies where id = match;
  if not found then return null; end if;
  select team into mine from public.lobby_players where lobby_id = match and user_id = me;
  return public.match_card(m) || jsonb_build_object('myTeam', mine)
    || case when mine is null then '{}' else jsonb_build_object(
      'votes', coalesce((select jsonb_agg(jsonb_build_object('team', team, 'pick', winning_team)) from public.match_votes where lobby_id = match), '[]'),
      'messages', coalesce((select jsonb_agg(x order by (x->>'id')::bigint) from (select jsonb_build_object('id', c.id, 'body', c.body, 'at', c.created_at,
        'player', public.player_card(c.user_id)) as x from public.match_messages c where c.lobby_id = match order by c.id desc limit 100) latest), '[]')) end;
end $$;

create or replace function public.get_tournament(cup uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.tournaments;
begin
  perform public.current_player();
  perform public.close_overdue();
  select * into t from public.tournaments where id = cup;
  if not found then return null; end if;
  return public.tournament_card(t) || jsonb_build_object('rules', t.rules, 'games', coalesce((select jsonb_agg(jsonb_build_object(
    'round', round, 'slot', slot, 'player1', public.player_card(player1), 'player2', public.player_card(player2),
    'vote1', vote1, 'vote2', vote2, 'winner', winner) order by round, slot) from public.tournament_games where tournament_id = cup), '[]'));
end $$;

-- The whole history, so the two totals on the page are true.
-- shortcut: every entry is sent each time. Page it and add the sums here when someone has thousands.
create or replace function public.my_wallet() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  perform public.close_overdue();
  return coalesce((select jsonb_agg(x order by (x->>'id')::bigint desc) from (
    select jsonb_build_object('id', e.id, 'amount', e.amount, 'kind', e.kind, 'at', e.created_at, 'title', coalesce(l.title, t.title),
      'path', case when l.id is not null then '/matches/' || l.id when t.id is not null then '/tournaments/' || t.id end) as x
    from public.credit_entries e left join public.lobbies l on l.id = e.lobby_id left join public.tournaments t on t.id = e.tournament_id
    where e.user_id = me) every), '[]');
end $$;

-- Open cups and your own cups are always listed. Only the finished cups of others are cut to the newest.
create or replace function public.list_tournaments() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  perform public.close_overdue();
  return coalesce((select jsonb_agg(public.tournament_card(t) order by array_position(array['live', 'upcoming', 'completed'], t.status), t.start_date)
    from public.tournaments t where t.status in ('upcoming', 'live') or (t.status = 'completed' and (t.host_id = me
      or exists (select 1 from public.tournament_participants p where p.tournament_id = t.id and p.user_id = me)
      or t.id in (select o.id from public.tournaments o where o.status = 'completed' order by o.created_at desc limit 60)))), '[]');
end $$;

-- Cups count on Winners too.
create or replace function public.leaderboard(only_game text default null, days integer default null, my_college boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  return coalesce((select jsonb_agg(row_ order by (row_->>'won')::integer desc, (row_->>'cups')::integer desc, (row_->>'played')::integer, row_->>'name') from (
    select public.player_card(f.id) || jsonb_build_object('played', coalesce(g.played, 0), 'won', coalesce(g.won, 0), 'cups', coalesce(c.cups, 0)) as row_
    from public.profiles f
    left join (select p.user_id, count(*) as played, count(*) filter (where p.team = l.winning_team) as won
      from public.lobby_players p join public.lobbies l on l.id = p.lobby_id
      where l.status = 'completed' and (only_game is null or l.game = only_game) and (days is null or l.finished_at > now() - make_interval(days => days))
      group by p.user_id) g on g.user_id = f.id
    left join (select t.winner_id, count(*) as cups from public.tournaments t
      where t.status = 'completed' and (only_game is null or t.game = only_game) and (days is null or t.finished_at > now() - make_interval(days => days))
      group by t.winner_id) c on c.winner_id = f.id
    where (g.user_id is not null or c.winner_id is not null)
      and (not my_college or lower(f.college) = (select lower(college) from public.profiles where id = me))
    order by coalesce(g.won, 0) desc, coalesce(c.cups, 0) desc, coalesce(g.played, 0) limit 100) best), '[]');
end $$;

-- How often each game was played, and the cups this player won.
create or replace function public.get_player(player uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.current_player();
  return (select public.player_card(player) || jsonb_build_object('played', matches_played, 'won', matches_won, 'cups', tournaments_won, 'joinedAt', created_at,
    'plays', coalesce((select jsonb_object_agg(game, times) from (select l.game, count(*) as times from public.lobbies l join public.lobby_players p on p.lobby_id = l.id
      where p.user_id = player and l.status = 'completed' group by l.game) each_game), '{}'),
    'trophies', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'game', t.game) order by t.finished_at desc)
      from public.tournaments t where t.winner_id = player and t.status = 'completed'), '[]'),
    'matches', coalesce((select jsonb_agg(public.match_card(l) order by l.finished_at desc) from (select l.* from public.lobbies l
      join public.lobby_players p on p.lobby_id = l.id where p.user_id = player and l.status = 'completed' order by l.finished_at desc limit 20) l), '[]'))
    from public.profiles where id = player);
end $$;
