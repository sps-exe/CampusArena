import re
two = open('supabase/migrations/0002_fair_play.sql', encoding='utf-8').read()
three = open('supabase/migrations/0003_campus_now.sql', encoding='utf-8').read()

def fn(source, name):
    body = re.search(r'create (?:or replace )?function public\.%s\(.*?end \$\$;\n' % name, source, re.S).group(0)
    return re.sub(r'^create (?:or replace )?function', 'create or replace function', body)

def change(body, old, new):
    assert body.count(old) == 1, old
    return body.replace(old, new)

out = ["""-- Fixes for what was found by playing. Only functions change, no table does. Run after 0003.
-- Each one has a test in client/tests/fixes.test.js.
"""]

out.append("""-- Characters that take no room must not make a name, a title or a message out of nothing.
""" + change(fn(two, 'clean_text'), "  value := trim(regexp_replace(coalesce(value, ''), '[ \\t]+', ' ', 'g'));\n",
r"""  value := regexp_replace(coalesce(value, ''), '[\u00AD\u115F\u1160\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2800\u3164\uFEFF\uFFA0]', '', 'g');
  value := trim(regexp_replace(value, '[ \t\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+', ' ', 'g'));
  if value ~ '^[\s\u200C\u200D]*$' then value := ''; end if; -- joiners alone are invisible too, inside words and emoji they stay
"""))

b = fn(two, 'handle_new_user')
b = change(b, "left(coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)), 40),",
 "left(coalesce(nullif(public.clean_text(new.raw_user_meta_data->>'name', 100000, 'Your name'), ''), split_part(new.email, '@', 1)), 40),")
b = change(b, "left(coalesce(nullif(trim(new.raw_user_meta_data->>'college'), ''), split_part(new.email, '@', 2)), 60));",
 "left(coalesce(nullif(public.clean_text(new.raw_user_meta_data->>'college', 100000, 'College'), ''), split_part(new.email, '@', 2)), 60));")
out.append(b)

# A winner can only be named once the game can have happened. Ten minutes early is fine.
out.append("""-- Nobody can win a game before it can have happened. Without this, an early "I won" was paid out when
-- the other player, who was still waiting for the day, stayed silent.
""" + change(fn(two, 'vote_result'), "  insert into public.match_votes (lobby_id, team, winning_team, user_id)",
"""  if pick > 0 and m.starts_at > now() + interval '10 minutes' then raise exception 'You can say who won after the start time'; end if;
  insert into public.match_votes (lobby_id, team, winning_team, user_id)"""))

out.append("""-- A game or cup whose time ran out cannot be joined, even before anyone opened a list.
""" + change(fn(two, 'join_match'), "if m.status <> 'open' then", "if m.status <> 'open' or m.starts_at < now() - interval '1 day' then"))
out.append(change(fn(two, 'join_tournament'), "if t.status is distinct from 'upcoming' then", "if t.status is distinct from 'upcoming' or t.start_date < now() - interval '2 days' then"))

out.append("""-- The referee hears about it when someone leaves, as the starter of a game does.
""" + change(fn(two, 'leave_tournament'), "  perform public.move_credits(me, t.entry_fee, 'refund', null, cup);\n",
"""  perform public.move_credits(me, t.entry_fee, 'refund', null, cup);
  perform public.notify_player(t.host_id, format('%s left "%s"', (select name from public.profiles where id = me), t.title), '/tournaments/' || cup);
"""))

out.append("""-- Held coins come back on whichever page is opened first, not only on the Play and Cups pages.
""" + change(fn(three, 'get_me'), "begin\n", "begin\n  perform public.close_overdue();\n"))
out.append(change(fn(two, 'get_match'), "begin\n", "begin\n  perform public.close_overdue();\n"))
out.append(change(fn(two, 'get_tournament'), "  perform public.current_player();\n", "  perform public.current_player();\n  perform public.close_overdue();\n"))

b = change(fn(two, 'my_wallet'), "begin\n", "begin\n  perform public.close_overdue();\n")
b = change(b, "where e.user_id = me order by e.id desc limit 200) recent), '[]');", "where e.user_id = me) every), '[]');")
out.append("""-- The whole history, so the two totals on the page are true.
-- shortcut: every entry is sent each time, page it and add the sums here when someone has thousands.
""" + b)

b = change(fn(two, 'list_tournaments'), "begin\n  perform public.current_player();", "declare me uuid := public.current_player();\nbegin")
b = change(b, "    from (select * from public.tournaments where status <> 'cancelled' order by created_at desc limit 60) t), '[]');",
"""    from public.tournaments t where t.status in ('upcoming', 'live') or (t.status = 'completed' and (t.host_id = me
      or exists (select 1 from public.tournament_participants p where p.tournament_id = t.id and p.user_id = me)
      or t.id in (select o.id from public.tournaments o where o.status = 'completed' order by o.created_at desc limit 60)))), '[]');""")
out.append("""-- Open cups and your own cups are always listed. Only other people's finished ones are cut to the newest.
""" + b)

out.append("""-- Cups count on Winners too.
""" + """create or replace function public.leaderboard(only_game text default null, days integer default null, my_college boolean default false)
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
""")

out.append("""-- How often each game was played, and the cups this player won.
""" + change(fn(two, 'get_player'), "  return (select public.player_card(player) || jsonb_build_object('played', matches_played, 'won', matches_won, 'cups', tournaments_won, 'joinedAt', created_at,\n",
"""  return (select public.player_card(player) || jsonb_build_object('played', matches_played, 'won', matches_won, 'cups', tournaments_won, 'joinedAt', created_at,
    'plays', coalesce((select jsonb_object_agg(game, times) from (select l.game, count(*) as times from public.lobbies l join public.lobby_players p on p.lobby_id = l.id
      where p.user_id = player and l.status = 'completed' group by l.game) each_game), '{}'),
    'trophies', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'game', t.game) order by t.finished_at desc)
      from public.tournaments t where t.winner_id = player and t.status = 'completed'), '[]'),
"""))

open('supabase/migrations/0004_fixes.sql', 'w', encoding='utf-8', newline='\n').write('\n'.join(out))
