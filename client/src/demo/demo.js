// A full CampusArena in the browser: the real rules, with made-up players who answer on their own.
import { openRules } from './rules';

const PLAYERS = ['Riya Menon', 'Arjun Nair', 'Meera Iyer', 'Kabir Sethi', 'Ishaan Bose', 'Tara Kulkarni', 'Nikhil Rao', 'Zoya Khan'];
const HELLO = ['I am in. Common room at the start time?', 'Joined! Tell me where to find you.', 'Good luck. I will be there five minutes early.'];
const HOUR = 3_600_000;
const later = (hours) => new Date(Math.ceil((Date.now() + hours * HOUR) / (HOUR / 2)) * (HOUR / 2)).toISOString();
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export async function openDemo() {
  const { pg, addPlayer, callAs } = await openRules();
  const you = await addPlayer('Sam Player', 'you@campus.edu', 'Northfield College');
  const bots = [];
  for (const [i, name] of PLAYERS.entries()) bots.push(await addPlayer(name, `player${i}@campus.edu`, i % 3 ? 'Northfield College' : 'Lakeside Institute'));

  const host = (player, title, game, format, stake, hours, more = {}) =>
    callAs(player, 'create_match', { title, game, format, players: null, stake, starts_at: later(hours), rules: '', ...more });
  const play = async (players, title, game, winner, daysAgo) => {
    const match = await host(players[0], title, game, '1v1', 40, 1);
    await callAs(players[1], 'join_match', { match });
    await pg.query('update lobbies set starts_at = now() where id = $1', [match]); // a result needs a game that has started
    for (const player of players) await callAs(player, 'vote_result', { match, pick: winner });
    await pg.query("update lobbies set finished_at = now() - make_interval(days => $2), starts_at = now() - make_interval(days => $2) where id = $1", [match, daysAgo]);
    await pg.query('update credit_entries set created_at = now() - make_interval(days => $2) where lobby_id = $1', [match, daysAgo]);
  };

  const [riya, arjun, meera, kabir, ishaan, tara, nikhil, zoya] = bots;
  await play([riya, arjun], 'Sunday blitz', 'Chess', 1, 12);
  await play([riya, kabir], 'Mess hall rematch', 'Table Tennis', 1, 5);
  await play([you, meera], 'First to 21', 'Table Tennis', 1, 4);
  await play([tara, you], 'Hostel C derby', 'FIFA / EA FC', 1, 3);
  await play([you, arjun], 'Queen covers', 'Carrom', 1, 2);
  await play([nikhil, zoya], 'Rainbow Road, best of three', 'Mario Kart', 2, 1);

  await host(arjun, 'Ten-minute rapid', 'Chess', '1v1', 60, 3, { rules: 'Ten minutes each. Touch-move. Library lawn, bring nothing.' });
  await host(meera, 'Best of five at the gym', 'Table Tennis', '1v1', 40, 5, { rules: 'Best of five, games to 11. I have spare bats.' });
  const doubles = await host(kabir, 'Carrom doubles after dinner', 'Carrom', '2v2', 30, 7);
  await callAs(ishaan, 'join_match', { match: doubles, side: 2 });
  await host(tara, 'Hostel C against anyone', 'FIFA / EA FC', '1v1', 80, 9, { rules: 'Six-minute halves. No custom squads.' });
  const kart = await host(nikhil, 'Four karts, one trophy', 'Mario Kart', 'ffa', 25, 26, { players: 4 });
  await callAs(zoya, 'join_match', { match: kart });
  const squads = await host(ishaan, 'Custom room, squads', 'Valorant', '4v4', 20, 30);
  for (const player of [riya, arjun, zoya]) await callAs(player, 'join_match', { match: squads });
  await host(zoya, 'Three stocks, no items', 'Super Smash Bros', '1v1', 50, 50);

  const waiting = await host(you, 'Lunch break chess', 'Chess', '1v1', 50, 0.1, { rules: 'Five minutes each.' });
  await callAs(riya, 'join_match', { match: waiting });
  await pg.query("update lobbies set starts_at = now() - interval '30 minutes' where id = $1", [waiting]);
  await callAs(riya, 'send_message', { match: waiting, body: 'Table by the window. That was close!' });
  await callAs(riya, 'vote_result', { match: waiting, pick: 1 });

  const newCup = (player, title, game, size, fee, prize, hours, rules) =>
    callAs(player, 'create_tournament', { title, game, size, fee, prize, starts_at: later(hours), rules });
  const open = await newCup(riya, 'Winter table tennis cup', 'Table Tennis', 8, 25, 100, 20, 'Best of three, games to 11. Sports block, table 2.');
  for (const player of [arjun, kabir, tara, nikhil]) await callAs(player, 'join_tournament', { cup: open });
  const live = await newCup(kabir, 'Inter-hostel chess knockout', 'Chess', 8, 20, 60, 1, 'Fifteen minutes each. White is drawn by lot.');
  for (const player of [you, meera, ishaan, arjun, zoya, nikhil]) await callAs(player, 'join_tournament', { cup: live });
  await callAs(kabir, 'start_tournament', { cup: live });

  await pg.query('update profiles set credits = 5000 where id <> $1', [you]); // so they can match any stake
  await pg.query(`update notifications set seen = true where id not in (select id from notifications where user_id = $1 order by id desc limit 2)`, [you]);
  await pg.query("update credit_entries set created_at = now() - interval '14 days' where kind = 'welcome'");

  const around = () => pg.query('update profiles set last_seen = now() where id = any($1)', [[riya, meera, kabir, zoya]]); // their pages are open
  await around();

  // The players joined these cups one after the other, not all at once
  await pg.query('update tournament_participants p set registered_at = now() - n.nr * interval \'95 minutes\' from (select tournament_id, user_id, row_number() over (order by registered_at desc) as nr from tournament_participants) n where n.tournament_id = p.tournament_id and n.user_id = p.user_id');

  // Now and then one of the players does the next sensible thing.
  const attempt = (...args) => callAs(...args).catch(() => {}); // a full match or an empty balance is fine here
  let busy = false;
  const act = async () => {
    if (busy) return;
    busy = true;
    try {
      await around();
      const { rows: matches } = await pg.query(`select l.id, l.status, l.team_size, l.max_players / l.team_size as sides, y.team as mine,
          (select winning_team from match_votes v where v.lobby_id = l.id and v.team = y.team) as vote,
          (select count(*)::int from match_messages c where c.lobby_id = l.id and c.user_id <> $1) as said
        from lobbies l join lobby_players y on y.lobby_id = l.id and y.user_id = $1 where l.status in ('open', 'in_progress')`, [you]);
      for (const match of matches) {
        if (match.status === 'open') { await attempt(pick(bots), 'join_match', { match: match.id }); continue; }
        const { rows: others } = await pg.query('select user_id, team from lobby_players where lobby_id = $1 and user_id <> $2', [match.id, you]);
        if (!match.said) await attempt(pick(others).user_id, 'send_message', { match: match.id, body: pick(HELLO) });
        else if (match.vote !== null) {
          for (const other of others) if (other.team !== match.mine) await attempt(other.user_id, 'vote_result', { match: match.id, pick: match.vote });
        }
      }
      const { rows: cups } = await pg.query(`select t.id, t.status, t.host_id, t.max_participants as size, (select count(*)::int from tournament_participants p where p.tournament_id = t.id) as joined,
          exists (select 1 from tournament_participants p where p.tournament_id = t.id and p.user_id = $1) as playing
        from tournaments t where t.status in ('upcoming', 'live')`, [you]);
      for (const cup of cups) {
        if (cup.status === 'upcoming') {
          if (cup.host_id === you || (cup.playing && cup.joined < 6)) await attempt(pick(bots), 'join_tournament', { cup: cup.id });
          else if (cup.playing) await attempt(cup.host_id, 'start_tournament', { cup: cup.id });
          continue;
        }
        const { rows: games } = await pg.query('select round, slot, player1, player2, vote1, vote2 from tournament_games where tournament_id = $1 and winner is null and player1 is not null and player2 is not null', [cup.id]);
        for (const game of games) {
          const args = { cup: cup.id, round_: game.round, slot_: game.slot };
          const mine = game.player1 === you ? game.vote1 : game.vote2;
          if (![game.player1, game.player2].includes(you)) {
            const winner_ = pick([game.player1, game.player2]);
            await attempt(game.player1, 'report_game', { ...args, winner_ });
            await attempt(game.player2, 'report_game', { ...args, winner_ });
          } else if (mine) await attempt(game.player1 === you ? game.player2 : game.player1, 'report_game', { ...args, winner_: mine });
        }
      }
    } finally {
      busy = false;
    }
  };
  const timer = setInterval(act, 4000);

  return { call: (name, args) => callAs(you, name, args), close: () => { clearInterval(timer); pg.close(); } };
}
