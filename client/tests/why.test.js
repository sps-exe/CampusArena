import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createDatabase } from '../src/demo/database.js';
import { explain, replayFor } from '../src/lib/why.js';

const read = (name) => readFileSync(new URL(`../supabase/migrations/${name}.sql`, import.meta.url), 'utf8');
const { pg, addPlayer, callAs } = await createDatabase(PGlite, ['0001_initial', '0002_fair_play', '0003_campus_now', '0004_fixes', '0005_invisible_names'].map(read));
after(() => pg.close());
const [ana, ben, cal] = await Promise.all(['Ana', 'Ben', 'Cal'].map((name) => addPlayer(name, `${name.toLowerCase()}@iitd.ac.in`, 'IIT Delhi')));
const soon = () => new Date(Date.now() + 60_000).toISOString(); // results can be given from 10 minutes before the start

/** Does something as a player, and returns what the screen says about it, like useAction. */
async function act(player, name, args) {
  const before = (await callAs(player, 'get_me')).credits;
  const result = await callAs(player, name, args);
  const cup = args.cup ?? (name === 'create_tournament' ? result : null);
  const match = args.match ?? (name === 'create_match' ? result : null);
  const look = cup ? await callAs(player, 'get_tournament', { cup }) : match ? await callAs(player, 'get_match', { match }) : null;
  return { result, look, ...explain(name, { before, after: (await callAs(player, 'get_me')).credits, look, args, me: player }) };
}
const game = { title: 'Lunch', game: 'Chess', format: '1v1', players: null, stake: 50, starts_at: soon(), rules: '' };

test('every step of a game is explained with the real balances', async () => {
  const started = await act(ana, 'create_match', game);
  assert.deepEqual([started.title, started.before, started.after, started.held], ['You started a game. 50 coins are held', 500, 450, 50]);
  const match = started.result;
  const joined = await act(ben, 'join_match', { match });
  assert.deepEqual([joined.title, joined.after, joined.held], ['You are in, and everyone is here!', 450, 100]);
  assert.equal(replayFor(started, await callAs(ana, 'get_match', { match })).held, 100, 'the coins in the middle grow when someone joins');

  assert.match((await act(ana, 'vote_result', { match, pick: 1 })).title, /answer is saved/);
  assert.equal(replayFor(started, await callAs(ana, 'get_match', { match })), null, 'an old explanation goes away');
  const no = await act(ben, 'vote_result', { match, pick: 2 });
  assert.deepEqual([no.title, no.held, no.after], ['You do not agree yet', 100, 450]);
  const yes = await act(ben, 'vote_result', { match, pick: 1 });
  assert.deepEqual([yes.title, yes.held, yes.after], ['You both say the same. Ana won.', 0, 450]);
  const seen = replayFor(null, await callAs(ana, 'get_match', { match }));
  assert.equal(seen.title, 'You both say the same. You won!', 'the other player is told too');

  const free = await act(ana, 'create_match', { ...game, stake: 0 });
  assert.equal(free.before, free.after);
  assert.doesNotMatch(free.title + free.why, /coins/);
  const stopped = await act(ana, 'leave_match', { match: free.result });
  assert.deepEqual([stopped.title, stopped.held], ['You stopped this game', 0]);
});

test('a cup is explained to its players and its referee', async () => {
  const made = await act(cal, 'create_tournament', { title: 'Hostel cup', game: 'Chess', size: 4, fee: 20, prize: 100, starts_at: soon(), rules: '' });
  assert.deepEqual([made.after - made.before, made.held], [-100, 100]);
  const cup = made.result;
  for (const player of [ana, ben]) assert.equal((await act(player, 'join_tournament', { cup })).title, 'You are in this cup!');
  assert.equal((await act(cal, 'start_tournament', { cup })).held, 140);
  const where = { cup, round_: 1, slot_: 1 };
  assert.equal((await act(ana, 'report_game', { ...where, winner_: ana })).title, 'Your answer is saved');
  assert.equal((await act(ben, 'report_game', { ...where, winner_: ben })).title, 'You two do not agree');
  const end = await act(cal, 'report_game', { ...where, winner_: ana });
  assert.deepEqual([end.title, end.held], ['Ana wins the cup!', 0]);
});
