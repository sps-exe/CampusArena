-- Who is here right now and what just happened, for the Play page. Only reads what players can
-- already open on their own: finished games, cups and names.

alter table public.profiles add column last_seen timestamptz;
create index on public.lobbies (finished_at desc) where status = 'completed';

-- The app asks for this every few seconds while its page is open, so it also says "I am here".
create or replace function public.get_me() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  update public.profiles set last_seen = now() where id = me and (last_seen is null or last_seen < now() - interval '30 seconds');
  return (select jsonb_build_object('id', id, 'name', name, 'college', college, 'email', email, 'credits', credits,
    'played', matches_played, 'won', matches_won, 'cups', tournaments_won, 'joinedAt', created_at,
    'canTopUp', credits + public.held_credits(me) < 100 and not exists (select 1 from public.credit_entries e
      where e.user_id = me and e.kind = 'top_up' and e.created_at > now() - interval '1 day'),
    'unseen', (select count(*) from public.notifications n where n.user_id = me and not n.seen))
    from public.profiles where id = me);
end $$;

create function public.campus_now() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.current_player();
begin
  return jsonb_build_object(
    'online', coalesce((select jsonb_agg(public.player_card(p.id) order by p.last_seen desc) from (select id, last_seen from public.profiles
      where id <> me and last_seen > now() - interval '2 minutes' order by last_seen desc limit 30) p), '[]'),
    'happened', coalesce((select jsonb_agg(n.item || jsonb_build_object('at', n.at) order by n.at desc) from (select * from (
      (select l.finished_at as at, jsonb_build_object('kind', 'match', 'path', '/matches/' || l.id, 'game', l.game, 'title', l.title,
          'winners', (select jsonb_agg(public.player_card(p.user_id) order by p.joined_at) from public.lobby_players p where p.lobby_id = l.id and p.team = l.winning_team),
          'losers', (select jsonb_agg(public.player_card(p.user_id) order by p.joined_at) from public.lobby_players p where p.lobby_id = l.id and p.team <> l.winning_team)) as item
        from public.lobbies l where l.status = 'completed' and l.finished_at is not null and l.winning_team is not null order by l.finished_at desc limit 8)
      union all
      (select p.registered_at, jsonb_build_object('kind', 'joined', 'path', '/tournaments/' || t.id, 'game', t.game, 'title', t.title, 'winners', jsonb_build_array(public.player_card(p.user_id)))
        from public.tournament_participants p join public.tournaments t on t.id = p.tournament_id where t.status <> 'cancelled' order by p.registered_at desc limit 8)
      union all
      (select t.finished_at, jsonb_build_object('kind', 'cup', 'path', '/tournaments/' || t.id, 'game', t.game, 'title', t.title, 'winners', jsonb_build_array(public.player_card(t.winner_id)))
        from public.tournaments t where t.status = 'completed' and t.winner_id is not null and t.finished_at is not null order by t.finished_at desc limit 8)
    ) everything order by at desc limit 8) n), '[]'));
end $$;

revoke execute on function public.campus_now() from public, anon;
grant execute on function public.campus_now() to authenticated;
