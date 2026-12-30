import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction } from '../lib/useData';
import { gameName } from '../lib/games';
import { coins, when } from '../lib/format';
import { NAME, NAME_HINT, coinQuestion, gameQuestion, timeQuestion } from '../lib/questions';
import Prize from '../components/Prize';
import Surface from '../components/Surface';
import Wizard from '../components/Wizard';
import { wizard } from '../lib/wizard';

export default function NewTournament() {
  const me = useSession((s) => s.me);
  const navigate = useNavigate();
  const { run, busy, error } = useAction();
  const [form, setForm] = useState({ game: 'Chess', title: '', size: 8, fee: 0, prize: 0, starts: null, rules: '', askFee: false, askPrize: false, askTime: false });
  const set = (changes) => setForm((old) => ({ ...old, ...changes, answered: true }));

  const questions = [
    gameQuestion(set),
    { title: 'What is the cup called?', input: <input key="title" aria-label="Name of the cup" value={form.title} onChange={(e) => set({ title: e.target.value })} required minLength={3} pattern={NAME} title={NAME_HINT} maxLength={60} placeholder="Winter chess cup" /> },
    { title: 'How many players can join?', options: [4, 8, 16].map((n) => ({ label: `${n} players`, value: n })), pick: (size) => set({ size }) },
    ...coinQuestion({ title: 'How many coins to join?', hint: 'Every player puts in the same. The winner of the cup gets them all.', most: 500, value: form.fee, asked: form.askFee, set, name: 'fee', flag: 'askFee', free: 'Free' }),
    ...coinQuestion({ title: 'Do you want to add coins to the prize?', hint: `These come from you. You have ${coins(me.credits)}.`, most: Math.min(5000, me.credits), value: form.prize, asked: form.askPrize, set, name: 'prize', flag: 'askPrize', free: 'No' }),
    ...timeQuestion({ value: form.starts, asked: form.askTime, set }),
    { title: 'Where do you play?', hint: 'You can also leave this empty.', input: <input key="rules" aria-label="Place" value={form.rules} onChange={(e) => set({ rules: e.target.value })} maxLength={500} placeholder="Sports block, table 2" /> }
  ];

  const create = async () => {
    const id = await run('create_tournament', { title: form.title, game: form.game, size: form.size, fee: form.fee, prize: form.prize, starts_at: new Date(Math.max(form.starts, Date.now() + 60_000)).toISOString(), rules: form.rules });
    if (!id) return;
    wizard.made = true;
    navigate(`/tournaments/${id}`, { replace: true });
  };

  return (
    <Wizard questions={questions} ready={form.answered && Number.isInteger(form.fee) && Number.isInteger(form.prize)}>
      <h1>Ready?</h1>
      <div className="board board-large"><Surface game={form.game} /><Prize amount={form.prize + form.fee * form.size} label="if full" /></div>
      <ul className="summary">
        <li>{form.title}: {gameName(form.game)}, up to {form.size} players</li>
        <li>{form.starts && when(form.starts)}{form.rules && `, ${form.rules}`}</li>
        <li>You are the referee. You start the cup and help when players do not agree, so you do not play yourself.</li>
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="button button-main button-big" disabled={busy} aria-busy={busy} onClick={create}>{busy ? 'One moment…' : 'Start my cup'}</button>
    </Wizard>
  );
}
