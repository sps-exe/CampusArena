import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createDatabase } from '../src/demo/database.js';
import { STORIES, createStage, damage } from '../src/demo/stories.js';
import { plainError, plainNews } from '../src/lib/words.js';

const read = (name) => readFileSync(new URL(`../supabase/migrations/${name}.sql`, import.meta.url), 'utf8');
const sql = read('0002_fair_play');
const stage = createStage(await createDatabase(PGlite, [read('0001_initial'), sql, read('0003_campus_now'), read('0004_fixes'), read('0005_invisible_names')]));
after(() => stage.close());

const playAll = async (story, cuts) => {
  const run = await stage.begin(cuts);
  const results = [];
  for (const step of story.steps) results.push(await run.play(step));
  return results;
};
const end = (results) => { const { you, riya, held } = results.at(-1).now; return [you, riya, held]; };

// [you, riya, held] at the end, with the rule and without it
const ENDS = {
  agree: [[550, 450, 0], [600, 500, 0]],
  both: [[500, 500, 0], [450, 550, 0]],
  noshow: [[500, 500, 0], [450, 450, 100]],
  nobody: [[500, 500, 0], [450, 500, 50]],
  twice: [[550, 450, 0], [650, 450, 0]]
};

for (const story of STORIES) test(`the story "${story.title}" ends as the page says, and goes wrong without its rule`, async () => {
  const fair = await playAll(story);
  assert.deepEqual(end(fair), ENDS[story.id][0]);
  for (const { now } of fair) assert.equal(now.you + now.riya + now.held, 1000, 'no coins appear or disappear');
  assert.equal(damage(fair.at(-1).now), '');

  const broken = await playAll(story, story.cuts);
  assert.deepEqual(end(broken), ENDS[story.id][1]);
  assert.notEqual(damage(broken.at(-1).now), '');

  assert.deepEqual(end(await playAll(story)), ENDS[story.id][0], 'the rules are whole again afterwards');
});

test('the texts of the stories match the real answers', async () => {
  const refused = async (id) => (await playAll(STORIES.find((story) => story.id === id))).map((result) => result.refused).filter(Boolean);
  assert.deepEqual(await refused('twice'), ['You are already in this game', 'This game is not being played']);
  for (const id of ['agree', 'both', 'noshow', 'nobody']) assert.deepEqual(await refused(id), []);
});

test('starting another story stops the one before', async () => {
  const old = await stage.begin();
  const next = await stage.begin();
  assert.equal(await old.play(STORIES[0].steps[0]), null);
  assert.equal((await next.play(STORIES[0].steps[0])).now.held, 50);
});

test('pop-ups from the database use the words of the screens', () => {
  const messages = [...(sql + read('0004_fixes')).matchAll(/raise exception '([^']+)'/g)].map((found) => plainError(found[1]));
  assert.ok(messages.length > 30);
  for (const message of messages) assert.doesNotMatch(message, /\b(host|stake|entry fee|top.?up|free-for-all|sign(ed)?.up|format)\b/i, message);

  const news = (message, path = '/matches/1') => plainNews({ message, path });
  assert.equal(news('"Chess" was called off: the host cancelled it'), '"Chess" was called off: the player who started it stopped it');
  assert.equal(news('"Cup" was called off: the host cancelled it', '/tournaments/1'), '"Cup" was called off: the referee stopped it');
  assert.equal(news('Ana signed up for "Cup"', '/tournaments/1'), 'Ana joined "Cup"');
  assert.equal(news('A result was entered in "Cup". Do you agree?', '/tournaments/1'), 'Someone said who won "Cup". Do you agree?');
  assert.equal(news('Ana joined "the host cancelled it"'), 'Ana joined "the host cancelled it"', 'names and titles stay as they are');
});
