import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createDatabase } from '../src/demo/database.js';

const read = (name) => readFileSync(new URL(`../supabase/migrations/${name}.sql`, import.meta.url), 'utf8');
const migrations = [read('0001_initial'), read('0002_fair_play'), read('0003_campus_now'), read('0004_fixes'), read('0005_invisible_names')];
const soon = () => new Date(Date.now() + 60_000).toISOString(); // results can be given from 10 minutes before the start

let ana, ben, cal, dev;
const { pg, addPlayer, callAs } = await createDatabase(PGlite, migrations);
const me = (player) => callAs(player, 'get_me');
const credits = async (player) => (await me(player)).credits;
const matchOf = (player, more = {}) => callAs(player, 'create_match', { title: 'Lunch game', game: 'Chess', format: '1v1', players: null, stake: 100, starts_at: soon(), rules: '', ...more });
const cupOf = (player, more = {}) => callAs(player, 'create_tournament', { title: 'Hostel cup', game: 'Chess', size: 4, fee: 50, prize: 100, starts_at: soon(), rules: '', ...more });
const everything = async () => (await pg.query('select coalesce(sum(credits), 0)::int as n from profiles')).rows[0].n;

beforeEach(async () => {
  await pg.exec('truncate auth.users cascade');
  [ana, ben, cal, dev] = await Promise.all(['Ana', 'Ben', 'Cal', 'Dev'].map((n) => addPlayer(n, `${n.toLowerCase()}@iitd.ac.in`, 'IIT Delhi')));
});

test('only college emails can sign up, and everyone starts with 500 credits', async () => {
  assert.equal(await credits(ana), 500);
  for (const email of ['x@gmail.com', 'x@edu.com', 'x@fake-edu.in']) await assert.rejects(addPlayer('X', email, 'Y'), /college email/);
  for (const email of ['x@cs.iitb.ac.in', 'y@mit.edu', 'z@vit.edu.in', 'w@ox.ac.uk']) assert.ok(await addPlayer('X', email, 'Y'));
});

test('players cannot touch tables or internal functions, or act without logging in', async () => {
  const run = (sql) => pg.transaction(async (tx) => { await tx.query('set local role authenticated'); await tx.query(sql); });
  for (const sql of ['select email from profiles', 'update profiles set credits = 9999', 'select * from lobbies', 'insert into credit_entries (user_id, amount, kind) values (gen_random_uuid(), 1, \'win\')',
    `select move_credits('${ana}', 1000, 'win')`, `select finish_match('${ana}', 1)`, 'select * from match_messages']) await assert.rejects(run(sql), /permission denied/, sql);
  await assert.rejects(callAs(null, 'get_me'), /Log in first/);
});

test('a duel: stakes are held, both sides must agree, the winner takes the pot', async () => {
  const id = await matchOf(ana);
  assert.equal(await credits(ana), 400);
  await assert.rejects(callAs(ana, 'join_match', { match: id }), /already in/);
  await callAs(ben, 'join_match', { match: id });
  assert.equal(await credits(ben), 400);
  await assert.rejects(callAs(cal, 'join_match', { match: id }), /no longer open/);
  await assert.rejects(callAs(cal, 'vote_result', { match: id, pick: 1 }), /not in this game/);
  await assert.rejects(callAs(ben, 'leave_match', { match: id }), /only leave before/);

  await callAs(ana, 'vote_result', { match: id, pick: 1 });
  assert.equal((await callAs(ana, 'get_match', { match: id })).status, 'in_progress');
  await callAs(ben, 'vote_result', { match: id, pick: 2 });
  assert.equal((await callAs(ana, 'get_match', { match: id })).status, 'in_progress');
  assert.equal((await callAs(cal, 'get_match', { match: id })).votes, undefined);
  await callAs(ben, 'vote_result', { match: id, pick: 1 });

  assert.equal((await callAs(ana, 'get_match', { match: id })).winningTeam, 1);
  assert.deepEqual([await credits(ana), await credits(ben)], [600, 400]);
  await assert.rejects(callAs(ana, 'vote_result', { match: id, pick: 1 }), /not being played/);
  const [first] = await callAs(ben, 'leaderboard');
  assert.deepEqual([first.name, first.won, first.played], ['Ana', 1, 1]);
  assert.equal(await everything(), 2000);
});

test('a match can be left, cancelled or called off, and stakes come back', async () => {
  const id = await matchOf(ana, { format: 'ffa', players: 3 });
  await callAs(ben, 'join_match', { match: id });
  await callAs(ben, 'leave_match', { match: id });
  assert.equal(await credits(ben), 500);
  await callAs(ben, 'join_match', { match: id });
  await callAs(ana, 'leave_match', { match: id });
  assert.deepEqual([await credits(ana), await credits(ben)], [500, 500]);

  const second = await matchOf(ana);
  await callAs(ben, 'join_match', { match: second });
  await callAs(ana, 'vote_result', { match: second, pick: 0 });
  await callAs(ben, 'vote_result', { match: second, pick: 0 });
  assert.equal((await callAs(ana, 'get_match', { match: second })).status, 'cancelled');
  assert.equal(await everything(), 2000);
});

test('nobody can stake credits they do not have', async () => {
  await matchOf(ana, { stake: 450 });
  await assert.rejects(matchOf(ana, { stake: 100 }), /enough coins/);
  const id = await matchOf(ben, { stake: 60 });
  await assert.rejects(callAs(ana, 'join_match', { match: id }), /enough coins/);
  assert.equal((await callAs(ben, 'get_match', { match: id })).players.length, 1);
  await assert.rejects(matchOf(ben, { stake: -50 }), /between 0 and 500/);
  await assert.rejects(matchOf(ben, { game: 'Poker' }), /from the list/);
  await assert.rejects(matchOf(ben, { starts_at: '2020-01-01' }), /start time/);
});

test('teams: players pick a side, and the winning side shares the pot', async () => {
  const id = await matchOf(ana, { format: '2v2' });
  await callAs(ben, 'join_match', { match: id, side: 1 });
  await assert.rejects(callAs(cal, 'join_match', { match: id, side: 1 }), /side is full/);
  await assert.rejects(callAs(cal, 'join_match', { match: id, side: 3 }), /side is full/);
  await callAs(cal, 'join_match', { match: id });
  await callAs(dev, 'join_match', { match: id });
  await callAs(ana, 'vote_result', { match: id, pick: 1 });
  await callAs(ben, 'vote_result', { match: id, pick: 1 });
  assert.equal((await callAs(ana, 'get_match', { match: id })).status, 'in_progress', 'one side cannot decide alone');
  await callAs(dev, 'vote_result', { match: id, pick: 1 });
  assert.deepEqual(await Promise.all([ana, ben, cal, dev].map(credits)), [600, 600, 400, 400]);
});

test('match chat is only for its players', async () => {
  const id = await matchOf(ana);
  await assert.rejects(callAs(cal, 'send_message', { match: id, body: 'hi' }), /Only players/);
  await callAs(ana, 'send_message', { match: id, body: ' Common room at 5? ' });
  assert.equal((await callAs(ana, 'get_match', { match: id })).messages[0].body, 'Common room at 5?');
  assert.equal((await callAs(cal, 'get_match', { match: id })).messages, undefined);
  await assert.rejects(callAs(ana, 'send_message', { match: id, body: '   ' }), /Write a message/);
});

test('a tournament runs from sign-up to prize, with a free pass for an uneven number', async () => {
  const cup = await cupOf(dev);
  assert.equal(await credits(dev), 400);
  await assert.rejects(callAs(dev, 'join_tournament', { cup }), /host cannot play/);
  for (const p of [ana, ben, cal]) await callAs(p, 'join_tournament', { cup });
  await assert.rejects(callAs(ana, 'start_tournament', { cup }), /Only the host/);
  await callAs(dev, 'start_tournament', { cup });
  await assert.rejects(callAs(ana, 'leave_tournament', { cup }), /already started/);

  let games = (await callAs(ana, 'get_tournament', { cup })).games;
  assert.equal(games.length, 3);
  const open = games.find((g) => g.round === 1 && !g.winner);
  const args = { cup, round_: 1, slot_: open.slot };
  await callAs(open.player1.id, 'report_game', { ...args, winner_: open.player1.id });
  await callAs(open.player2.id, 'report_game', { ...args, winner_: open.player2.id });
  assert.equal((await me(dev)).unseen, 4, 'the host is asked to decide');
  await callAs(dev, 'report_game', { ...args, winner_: open.player1.id });

  games = (await callAs(ana, 'get_tournament', { cup })).games;
  const final = games.find((g) => g.round === 2);
  for (const p of [final.player1.id, final.player2.id]) await callAs(p, 'report_game', { cup, round_: 2, slot_: 1, winner_: final.player2.id });
  const done = await callAs(ana, 'get_tournament', { cup });
  assert.equal(done.status, 'completed');
  assert.equal(done.winner.id, final.player2.id);
  assert.equal(await credits(final.player2.id), 700);
  assert.equal(await everything(), 2000);
});

test('cancelling a tournament returns every fee and the prize', async () => {
  const cup = await cupOf(dev);
  await callAs(ana, 'join_tournament', { cup });
  await callAs(ben, 'join_tournament', { cup });
  await callAs(ben, 'leave_tournament', { cup });
  await callAs(dev, 'leave_tournament', { cup });
  assert.deepEqual(await Promise.all([ana, ben, dev].map(credits)), [500, 500, 500]);
  await assert.rejects(callAs(ana, 'join_tournament', { cup }), /closed/);
});

test('forgotten matches close themselves', async () => {
  const open = await matchOf(ana);
  const agreed = await matchOf(ana, { stake: 50 });
  const stuck = await matchOf(cal, { stake: 50 });
  await callAs(ben, 'join_match', { match: agreed });
  await callAs(ben, 'join_match', { match: stuck });
  await callAs(ben, 'vote_result', { match: agreed, pick: 2 });
  await callAs(ben, 'vote_result', { match: stuck, pick: 2 });
  await callAs(cal, 'vote_result', { match: stuck, pick: 1 });
  await pg.exec("update lobbies set starts_at = now() - interval '8 days'; update match_votes set created_at = now() - interval '3 days'");
  await callAs(dev, 'list_matches');
  const status = async (id) => (await callAs(dev, 'get_match', { match: id })).status;
  assert.deepEqual([await status(open), await status(agreed), await status(stuck)], ['cancelled', 'completed', 'cancelled']);
  assert.deepEqual(await Promise.all([ana, ben, cal].map(credits)), [450, 550, 500]);
});

test('silence counts as agreement after two days, except for a lone answer in a free-for-all', async () => {
  const ffa = await matchOf(ana, { format: 'ffa', players: 4, stake: 10 });
  const stopped = await matchOf(ana, { stake: 10 });
  for (const p of [ben, cal, dev]) await callAs(p, 'join_match', { match: ffa });
  await callAs(ben, 'join_match', { match: stopped });
  await callAs(ana, 'vote_result', { match: ffa, pick: 1 });
  await callAs(ana, 'vote_result', { match: stopped, pick: 0 });
  const wait = () => pg.exec("update lobbies set starts_at = now() - interval '3 days'; update match_votes set created_at = now() - interval '3 days'");
  const status = async (id) => (await callAs(dev, 'get_match', { match: id })).status;
  await wait();
  await callAs(dev, 'list_matches');
  assert.deepEqual([await status(ffa), await status(stopped)], ['in_progress', 'cancelled']);
  await callAs(ben, 'vote_result', { match: ffa, pick: 1 });
  await wait();
  await callAs(dev, 'list_matches');
  assert.equal(await status(ffa), 'completed');
});

test('matches from before the new rules still show the right winner', async () => {
  const old = await PGlite.create();
  const { addPlayer: add, callAs: call } = await createDatabase({ create: async () => old }, [migrations[0]]);
  const [x, y] = [await add('Xi', 'x@mit.edu', 'MIT'), await add('Yan', 'y@mit.edu', 'MIT')];
  const { rows } = await old.query("insert into lobbies (title, game, host_id, bid_amount, status, winner_id) values ('Old game', 'Chess', $1, 0, 'completed', $2) returning id", [x, y]);
  await old.query('insert into lobby_players (lobby_id, user_id) values ($1, $2), ($1, $3)', [rows[0].id, x, y]);
  for (const sql of migrations.slice(1)) await old.exec(sql);
  const [first] = await call(x, 'leaderboard');
  assert.deepEqual([first.name, first.won], ['Yan', 1]);
});

test('functions added later are closed until someone opens them', async () => {
  await pg.exec('create function public.later() returns int language sql as $$ select 1 $$');
  await assert.rejects(callAs(ana, 'later'), /permission denied/);
  await pg.exec('drop function public.later()');
});

test('a player who is nearly out of credits can top up once a day', async () => {
  await assert.rejects(callAs(ana, 'claim_top_up'), /fewer than 100/);
  const id = await matchOf(ana, { stake: 450 });
  await assert.rejects(callAs(ana, 'claim_top_up'), /counting those in open games/);
  assert.equal((await me(ana)).canTopUp, false);
  await callAs(ben, 'join_match', { match: id });
  for (const p of [ana, ben]) await callAs(p, 'vote_result', { match: id, pick: 2 });
  assert.equal((await me(ana)).canTopUp, true);
  await callAs(ana, 'claim_top_up');
  assert.equal(await credits(ana), 150);
  await pg.query('update profiles set credits = 10 where id = $1', [ana]);
  await assert.rejects(callAs(ana, 'claim_top_up'), /once a day/);
});

test('the wallet adds up to the balance', async () => {
  const id = await matchOf(ana, { stake: 70 });
  await callAs(ben, 'join_match', { match: id });
  for (const p of [ana, ben]) await callAs(p, 'vote_result', { match: id, pick: 2 });
  for (const p of [ana, ben]) {
    const entries = await callAs(p, 'my_wallet');
    assert.equal(entries.reduce((sum, e) => sum + e.amount, 0), await credits(p));
  }
  assert.ok((await callAs(ben, 'my_notifications')).length > 0);
  assert.equal((await me(ben)).unseen, 0);
  assert.equal((await callAs(ana, 'get_player', { player: ben })).email, undefined);
});

test('the Play page shows who is here and what just happened, without private data', async () => {
  const id = await matchOf(ana, { stake: 20 });
  await callAs(ben, 'join_match', { match: id });
  for (const p of [ana, ben]) await callAs(p, 'vote_result', { match: id, pick: 2 });
  const cup = await cupOf(dev);
  await callAs(cal, 'join_tournament', { cup });
  await me(ben);

  let now = await callAs(ana, 'campus_now');
  assert.deepEqual(now.online.map((p) => p.name), ['Ben'], 'only players with an open page, and not yourself');
  const [joined, match] = now.happened;
  assert.deepEqual([joined.kind, joined.winners[0].name, joined.title], ['joined', 'Cal', 'Hostel cup']);
  assert.deepEqual([match.kind, match.winners[0].name, match.losers[0].name, match.path], ['match', 'Ben', 'Ana', `/matches/${id}`]);
  assert.doesNotMatch(JSON.stringify(now), /@|credits/);

  await callAs(dev, 'leave_tournament', { cup });
  await pg.exec("update profiles set last_seen = now() - interval '3 minutes'");
  now = await callAs(ana, 'campus_now');
  assert.deepEqual([now.online, now.happened.length], [[], 1], 'cancelled cups and closed pages disappear');
  await assert.rejects(callAs(null, 'campus_now'), /Log in first/);
});
