import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction } from '../lib/useData';
import { FORMATS, GAMES, gameName } from '../lib/games';
import { credits, inputDate } from '../lib/format';
import Board from '../components/Board';

const nextHour = () => inputDate(Math.ceil((Date.now() + 1_800_000) / 3_600_000) * 3_600_000);

export default function NewMatch() {
  const me = useSession((s) => s.me);
  const navigate = useNavigate();
  const { run, busy, error } = useAction();
  const [form, setForm] = useState({ title: '', game: 'Chess', format: '1v1', players: 4, stake: Math.min(50, me.credits), starts: nextHour(), rules: '' });
  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value });
  const format = FORMATS.find((item) => item.value === form.format);
  const size = format.players ?? Number(form.players);
  const stake = Number(form.stake) || 0;

  const submit = async (event) => {
    event.preventDefault();
    const id = await run('create_match', { title: form.title, game: form.game, format: form.format, players: size, stake, starts_at: new Date(form.starts).toISOString(), rules: form.rules }, 'Match created');
    if (id) navigate(`/matches/${id}`, { replace: true });
  };

  return (
    <div className="split">
      <form onSubmit={submit}>
        <h1>Host a match</h1>
        <div className="field"><label htmlFor="title">Title</label><input id="title" value={form.title} onChange={set('title')} required minLength={3} maxLength={60} placeholder="Best of three after class" /></div>
        <div className="field"><label htmlFor="game">Game</label><select id="game" value={form.game} onChange={set('game')}>{GAMES.map((name) => <option key={name} value={name}>{gameName(name)}</option>)}</select>
          {form.game === 'Custom' && <p className="hint">Name the game in the title.</p>}</div>
        <fieldset className="choices"><legend>Format</legend>{FORMATS.map((item) => (
          <label key={item.value}><input type="radio" name="format" value={item.value} checked={form.format === item.value} onChange={set('format')} /><span>{item.label}</span></label>
        ))}</fieldset>
        {!format.players && <div className="field"><label htmlFor="players">Players</label><select id="players" value={form.players} onChange={set('players')}>{[3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}</select></div>}
        <div className="field-row">
          <div className="field"><label htmlFor="stake">Stake for each player</label><input id="stake" type="number" min="0" max={Math.min(500, me.credits)} step="1" required value={form.stake} onChange={set('stake')} aria-describedby="stake-hint" />
            <p id="stake-hint" className="hint">You have {credits(me.credits)}. Use 0 for a friendly game.</p></div>
          <div className="field"><label htmlFor="starts">Starts</label><input id="starts" type="datetime-local" required value={form.starts} onChange={set('starts')} /></div>
        </div>
        <div className="field"><label htmlFor="rules">Rules and place (optional)</label><textarea id="rules" rows="3" maxLength={500} value={form.rules} onChange={set('rules')} placeholder="Five minutes each, common room of Hostel B" /></div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row"><button className="button button-main" disabled={busy}>{busy ? 'Creating…' : 'Create match'}</button><button type="button" className="button" onClick={() => navigate(-1)}>Cancel</button></div>
      </form>
      <aside className="preview">
        <Board large game={form.game} size={size} teamSize={form.format === 'ffa' ? 1 : size / 2} stake={stake} meId={me.id} players={[{ ...me, team: 1 }]} />
        <p>{stake ? `Your ${credits(stake)} go into the pot now. You get them back if you cancel before it fills up.` : 'Nobody pays anything, but the result still counts on the leaderboard.'}</p>
      </aside>
    </div>
  );
}
