import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction } from '../lib/useData';
import { FORMATS, GAMES, gameName } from '../lib/games';
import { coins, firstName, when } from '../lib/format';
import { NAME, NAME_HINT, coinQuestion, gameQuestion, timeQuestion } from '../lib/questions';
import Board from '../components/Board';
import Wizard from '../components/Wizard';
import { wizard } from '../lib/wizard';

export default function NewMatch() {
  const me = useSession((s) => s.me);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const chosen = GAMES.includes(params.get('game')) ? params.get('game') : null;
  const { run, busy, error } = useAction();
  const [form, setForm] = useState({ game: chosen ?? 'Chess', title: '', format: FORMATS[0], size: 2, stake: 0, starts: null, rules: '', askSize: false, askCoins: false, askTime: false });
  const set = (changes) => setForm((old) => ({ ...old, ...changes, answered: true }));
  const people = [{ ...me, team: 1 }];

  const questions = [
    gameQuestion(set),
    ...(form.game === 'Custom' ? [{ title: 'What is your game called?', input: <input key="title" aria-label="Name of the game" value={form.title} onChange={(e) => set({ title: e.target.value })} required minLength={3} pattern={NAME} title={NAME_HINT} maxLength={60} placeholder="Ludo" /> }] : []),
    {
      title: 'How many players?',
      options: FORMATS.map((format) => ({ label: format.label, hint: format.hint, value: format, picture: <Board game={form.game} size={format.size} teamSize={format.teamSize} players={people} stake={0} meId={me.id} /> })),
      pick: (format) => set({ format, size: format.size })
    },
    ...(form.format.value === 'ffa' ? [{ title: 'How many exactly?', options: [3, 4, 5, 6, 7, 8].map((n) => ({ label: `${n} players`, value: n })), pick: (size) => set({ size }) }] : []),
    ...coinQuestion({ title: 'How many coins to play?', hint: `Every player puts in the same. The winner gets them all. You have ${coins(me.credits)}.`, most: Math.min(500, me.credits), value: form.stake, asked: form.askCoins, set, name: 'stake', flag: 'askCoins' }),
    ...timeQuestion({ value: form.starts, asked: form.askTime, set }),
    { title: 'Where do you meet?', hint: 'Write the place or the room code. You can also leave this empty.', input: <input key="rules" aria-label="Place" value={form.rules} onChange={(e) => set({ rules: e.target.value })} maxLength={500} placeholder="Common room, Hostel B" /> }
  ];

  const create = async () => {
    const id = await run('create_match', {
      title: form.game === 'Custom' ? form.title : `${gameName(form.game)} with ${firstName(me)}`.slice(0, 60),
      game: form.game, format: form.format.value, players: form.size, stake: form.stake,
      starts_at: new Date(Math.max(form.starts, Date.now() + 60_000)).toISOString(), rules: form.rules
    });
    if (!id) return;
    wizard.made = true;
    navigate(`/matches/${id}`, { replace: true });
  };

  return (
    <Wizard questions={questions} ready={form.answered && Number.isInteger(form.stake)} start={chosen ? 1 : 0}>
      <h1>Ready?</h1>
      <Board large game={form.game} size={form.size} teamSize={form.format.teamSize} stake={form.stake} meId={me.id} players={people} />
      <ul className="summary">
        <li>{form.game === 'Custom' ? form.title : gameName(form.game)}, {form.format.value === 'ffa' ? `${form.size} players` : form.format.label}</li>
        <li>{form.starts && when(form.starts)}{form.rules && `, ${form.rules}`}</li>
        <li>{form.stake ? `You put in ${coins(form.stake)} now. You get them back if nobody comes.` : 'Free, just for fun'}</li>
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="button button-main button-big" disabled={busy} aria-busy={busy} onClick={create}>{busy ? 'One moment…' : 'Start my game'}</button>
    </Wizard>
  );
}
