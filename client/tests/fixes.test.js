// One test for each rule bug that was found by playing: each failed before 0004_fixes.sql.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { after, beforeEach, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createDatabase } from '../src/demo/database.js';

const folder = new URL('../supabase/migrations/', import.meta.url);
const { pg, addPlayer, callAs } = await createDatabase(PGlite, readdirSync(folder).sort().map((file) => readFileSync(new URL(file, folder), 'utf8')));
after(() => pg.close());

const soon = (ms = 3_600_000) => new Date(Date.now() + ms).toISOString();
let ana, ben, cal;
const matchOf = (player, more = {}) => callAs(player, 'create_match', { title: 'Lunch game', game: 'Chess', format: '1v1', players: null, stake: 100, starts_at: soon(), rules: '', ...more });
const cupOf = (player, more = {}) => callAs(player, 'create_tournament', { title: 'Hostel cup', game: 'Chess', size: 4, fee: 50, prize: 100, starts_at: soon(), rules: '', ...more });
const credits = async (player) => (await callAs(player, 'get_me')).credits;

beforeEach(async () => {
  await pg.exec('truncate auth.users cascade');
  [ana, ben, cal] = await Promise.all(['Ana', 'Ben', 'Cal'].map((n) => addPlayer(n, `${n.toLowerCase()}@iitd.ac.in`, 'IIT Delhi')));
});

test('nobody can name a winner before the start time, but "we did not play" always works', async () => {
  const id = await matchOf(ana, { starts_at: soon(86_400_000) });
  await callAs(ben, 'join_match', { match: id });
  await assert.rejects(callAs(ana, 'vote_result', { match: id, pick: 1 }), /after the start time/);
  await callAs(ana, 'vote_result', { match: id, pick: 0 });
  await callAs(ben, 'vote_result', { match: id, pick: 0 });
  assert.equal((await callAs(ana, 'get_match', { match: id })).status, 'cancelled');

  const nearly = await matchOf(ana, { starts_at: soon(5 * 60_000) });
  await callAs(ben, 'join_match', { match: nearly });
  await callAs(ana, 'vote_result', { match: nearly, pick: 1 });
});

test('an expired open game or cup cannot be joined, and its coins come back on any page', async () => {
  const id = await matchOf(ana);
  const cup = await cupOf(cal);
  await pg.exec("update lobbies set starts_at = now() - interval '10 days'; update tournaments set start_date = now() - interval '10 days'");
  await assert.rejects(callAs(ben, 'join_match', { match: id }), /no longer open/);
  await assert.rejects(callAs(ben, 'join_tournament', { cup }), /closed/i);
  assert.equal(await credits(ben), 500);
  assert.deepEqual([await credits(ana), await credits(cal)], [500, 500], 'opening any page gives the held coins back');
  assert.equal((await callAs(ben, 'get_match', { match: id })).status, 'cancelled');
});

test('my cup stays in the list however many newer cups there are', async () => {
  const mine = await cupOf(cal);
  await callAs(ana, 'join_tournament', { cup: mine });
  await pg.query(`insert into tournaments (title, game, format, entry_fee, prize_pool, max_participants, start_date, host_id, status, created_at)
    select 'Newer ' || n, 'Chess', 'single-elim', 0, 0, 4, now() + interval '1 day', $1, 'completed', now() + n * interval '1 second' from generate_series(1, 70) n`, [ben]);
  const list = await callAs(ana, 'list_tournaments');
  assert.ok(list.some((cup) => cup.id === mine));
  assert.equal(list.filter((cup) => cup.status === 'completed').length, 60);
});

test('a cup win shows on Winners and on the champion page', async () => {
  const cup = await cupOf(cal);
  for (const p of [ana, ben]) await callAs(p, 'join_tournament', { cup });
  await callAs(cal, 'start_tournament', { cup });
  for (const p of [ana, ben]) await callAs(p, 'report_game', { cup, round_: 1, slot_: 1, winner_: ana });
  const [first, ...rest] = await callAs(ben, 'leaderboard');
  assert.deepEqual([first.name, first.cups, first.won, first.played, rest.length], ['Ana', 1, 0, 0, 0]);
  assert.deepEqual(await callAs(ben, 'leaderboard', { only_game: 'Carrom' }), []);
  const page = await callAs(ben, 'get_player', { player: ana });
  assert.deepEqual(page.trophies.map((t) => [t.id, t.title]), [[cup, 'Hostel cup']]);
});

test('coin totals and games played count everything, not only the newest', async () => {
  await pg.query("insert into credit_entries (user_id, amount, kind) select $1, 1, 'win' from generate_series(1, 250)", [ana]);
  assert.equal((await callAs(ana, 'my_wallet')).length, 251);
  await pg.query(`with made as (insert into lobbies (title, game, host_id, bid_amount, max_players, status, winning_team, finished_at)
    select 'G', 'Chess', $1, 0, 2, 'completed', 1, now() from generate_series(1, 22) returning id) insert into lobby_players (lobby_id, user_id, team) select id, $1, 1 from made`, [ana]);
  const page = await callAs(ben, 'get_player', { player: ana });
  assert.deepEqual([page.plays, page.matches.length], [{ Chess: 22 }, 20]);
});

test('a name or college cannot be invisible', async () => {
  const blank = '\u200B\u200B';
  await assert.rejects(callAs(ana, 'update_profile', { new_name: blank, new_college: blank }), /Enter your name/);
  await assert.rejects(callAs(ana, 'update_profile', { new_name: '\u00A0\u3164\u200D', new_college: 'MIT' }), /Enter your name/);
  await callAs(ana, 'update_profile', { new_name: ' \u202EAna\u200B  Roy ', new_college: 'MIT' });
  assert.equal((await callAs(ana, 'get_me')).name, 'Ana Roy');
  const ghost = await addPlayer(blank, 'ghost@iitd.ac.in', blank);
  assert.deepEqual([(await callAs(ghost, 'get_me')).name, (await callAs(ghost, 'get_me')).college], ['ghost', 'iitd.ac.in']);
});

test('the referee is told when a player leaves the cup', async () => {
  const cup = await cupOf(cal);
  await callAs(ana, 'join_tournament', { cup });
  await callAs(ana, 'leave_tournament', { cup });
  assert.equal((await callAs(cal, 'my_notifications'))[0].message, 'Ana left "Hostel cup"');
});

test('characters from 0005 cannot make a name either, and emoji stay', async () => {
  for (const code of [0x2066, 0xfe0f, 0x34f, 0x180e, 0xe0020, 0x206a, 0x17b4]) {
    await assert.rejects(callAs(ana, 'update_profile', { new_name: String.fromCodePoint(code, code), new_college: 'IIT Delhi' }), /Enter your name/);
  }
  await callAs(ana, 'update_profile', { new_name: 'Ana \u2764\uFE0F', new_college: 'IIT Delhi' });
  assert.equal((await callAs(ana, 'get_me')).name, 'Ana \u2764\uFE0F');
});
