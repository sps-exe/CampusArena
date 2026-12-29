// The stories on the "What happens to the coins?" page. Every step calls the real rules in
// supabase/migrations. "cuts" takes one rule out of them, to show what it is there for.

export const PRICE = 50;
const START = 500; // everyone's welcome coins

const starts = (who) => ({ who, does: `${who === 'you' ? 'You start' : 'Riya starts'} a carrom game for ${PRICE} coins each`, call: ['create_match'] });
const joins = (who) => ({ who, does: `${who === 'you' ? 'You join' : 'Riya joins'} the game`, call: ['join_match'] });
const says = (who, words, pick) => ({ who, does: `${who === 'you' ? 'You say' : 'Riya says'}: “${words}”`, call: ['vote_result', { pick }] });

export const STORIES = [
  {
    id: 'agree', title: 'You both agree',
    steps: [
      { ...starts('riya'), why: 'Riya’s coins are held for this game from now on, so they cannot be spent twice.' },
      { ...joins('you'), why: 'Your coins are held too. Nobody can lose and then not pay.' },
      { ...says('you', 'I won', 2), why: 'One answer is not enough. The app asks Riya.' },
      { ...says('riya', 'You won', 2), why: 'Both answers are the same, so the coins are given out.' }
    ],
    rule: 'Coins are taken when you join, not when you lose.',
    missing: 'the coins are not taken when someone joins',
    cuts: [['create_match', "perform public.move_credits(me, -stake, 'stake', made);", ''], ['join_match', "perform public.move_credits(me, -m.bid_amount, 'stake', match);", '']]
  },
  {
    id: 'both', title: 'You both say “I won”',
    steps: [
      starts('riya'), joins('you'),
      { ...says('riya', 'I won', 1), why: 'One answer is not enough. The app asks you.' },
      { ...says('you', 'I won', 2), why: 'You do not agree, so nobody gets the coins. You can talk in the game and change your answers.' },
      { does: 'A week goes by and you still do not agree', later: '8 days', why: 'The game is called off and everyone gets their own coins back.' }
    ],
    rule: 'Both of you must say the same. If you never agree, everyone gets their coins back after a week.',
    missing: 'the first answer counts',
    cuts: [['vote_result', 'if agreed * 2 > sides then', 'if true then']]
  },
  {
    id: 'noshow', title: 'Riya does not come',
    steps: [
      starts('you'), joins('riya'),
      { ...says('you', 'We did not play', 0), why: 'The app asks Riya. The coins stay held until she answers.' },
      { does: 'Two days go by and Riya says nothing', later: '49 hours', why: 'Silence for two days means yes. Everyone gets their coins back.' }
    ],
    rule: 'If one side stays silent for two days, the other answer counts. So always answer, or the other player decides for you.',
    missing: 'the app waits for an answer for ever',
    cuts: [['close_overdue', "status = 'in_progress' and starts_at < now() - interval '2 days'", 'false']]
  },
  {
    id: 'nobody', title: 'Nobody joins',
    steps: [
      { ...starts('you'), why: 'Your coins are held. You can stop the game and get them back at any time.' },
      { does: 'A day goes by and nobody joins', later: '25 hours', why: 'The game is closed and your coins come back.' }
    ],
    rule: 'A game that nobody joins closes itself one day after its start time.',
    missing: 'games that nobody joins stay open for ever',
    cuts: [['close_overdue', "status = 'open' and starts_at < now() - interval '1 day'", 'false']]
  },
  {
    id: 'twice', title: 'You press twice',
    steps: [
      starts('riya'), joins('you'),
      { ...joins('you'), does: 'You press Join again', why: 'You pay once, however often you press.' },
      says('riya', 'You won', 2),
      { ...says('you', 'I won', 2), why: 'Both answers are the same, so the coins are given out.' },
      { ...says('you', 'I won', 2), does: 'You press “I won” again', why: 'The game is over, so the coins cannot be given out a second time.' }
    ],
    rule: 'Every game is paid out once. After that, nothing can change it.',
    missing: 'the app does not check whether the game is already over',
    cuts: [['vote_result', "if m.status <> 'in_progress' then raise exception 'This game is not being played'; end if;", '']]
  }
];

/** What went wrong without the rule, read from the real balances. */
export function damage({ you, riya, held }) {
  const extra = you + riya + held - 2 * START;
  if (extra > 0) return `${extra} coins came from nowhere. If that can happen, coins are worth nothing.`;
  if (held > 0) return `${held} coins are stuck. Nobody can ever get them back.`;
  if (riya > START) return `Riya got all the coins just by pressing first. Your answer came too late.`;
  return '';
}

/** Plays stories, one step at a time, in a database made by createDatabase. */
export function createStage({ pg, addPlayer, callAs }) {
  const originals = new Map();
  let ids = {};
  let match = null;
  let current = 0;
  let line = Promise.resolve();
  const inTurn = (job) => { line = line.then(job, job); return line; };

  const look = async () => {
    const { rows } = await pg.query('select id, credits from profiles');
    const { rows: [pot] } = await pg.query('select greatest(0, -coalesce(sum(amount), 0))::int as held from credit_entries where lobby_id is not null');
    const of = (id) => rows.find((row) => row.id === id).credits;
    return { you: of(ids.you), riya: of(ids.riya), held: pot.held, match: match && await callAs(ids.you, 'get_match', { match }) };
  };

  const setRules = async (cuts) => {
    for (const sql of originals.values()) await pg.exec(sql);
    for (const [name, rule, instead] of cuts) {
      if (!originals.has(name)) originals.set(name, (await pg.query('select pg_get_functiondef(oid) as sql from pg_proc where proname = $1', [name])).rows[0].sql);
      const changed = originals.get(name).replace(rule, instead);
      if (changed === originals.get(name)) throw new Error(`Rule not found in ${name}`);
      await pg.exec(changed);
    }
  };

  const act = async ({ who, call, later }) => {
    if (later) {
      // Only the clock is pretend: the game gets older, then someone opens the Play page.
      await pg.query('update lobbies set starts_at = starts_at - $1::interval', [later]);
      await pg.query('update match_votes set created_at = created_at - $1::interval', [later]);
      await callAs(ids.you, 'list_matches');
      return '';
    }
    const [name, args] = call;
    try {
      if (name === 'create_match') match = await callAs(ids[who], name, { title: 'Carrom with Riya', game: 'Carrom', format: '1v1', players: null, stake: PRICE, starts_at: new Date().toISOString(), rules: '' });
      else await callAs(ids[who], name, { match, ...args });
      return '';
    } catch (error) {
      if (error.code !== 'P0001') throw error;
      return error.message; // the rules said no
    }
  };

  /** Starts again with two new players. Returns { now, play }. An older run stops working. */
  const begin = (cuts = []) => {
    const run = ++current;
    return inTurn(async () => {
      if (run !== current) return null;
      await setRules(cuts);
      await pg.exec('truncate auth.users cascade');
      match = null;
      ids = { you: await addPlayer('Sam Player', 'you@campus.edu', 'Northfield College'), riya: await addPlayer('Riya Menon', 'riya@campus.edu', 'Northfield College') };
      let now = await look();
      return {
        now,
        youId: ids.you,
        play: (step) => inTurn(async () => {
          if (run !== current) return null;
          const before = now;
          const refused = await act(step);
          now = await look();
          return { step, before, now, refused };
        })
      };
    });
  };

  return { begin, close: () => { current++; return inTurn(() => pg.close()); } };
}
