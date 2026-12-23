import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction } from '../lib/useData';
import { GAMES, gameName } from '../lib/games';
import { credits, inputDate } from '../lib/format';
import Surface from '../components/Surface';

const tomorrowEvening = () => { const date = new Date(Date.now() + 86_400_000); date.setHours(18, 0, 0, 0); return inputDate(date.getTime()); };

export default function NewTournament() {
  const me = useSession((s) => s.me);
  const navigate = useNavigate();
  const { run, busy, error } = useAction();
  const [form, setForm] = useState({ title: '', game: 'Chess', size: '8', fee: 20, prize: 0, starts: tomorrowEvening(), rules: '' });
  const set = (name) => (event) => setForm({ ...form, [name]: event.target.value });
  const [fee, prize, size] = [Number(form.fee) || 0, Number(form.prize) || 0, Number(form.size)];

  const submit = async (event) => {
    event.preventDefault();
    const id = await run('create_tournament', { title: form.title, game: form.game, size, fee, prize, starts_at: new Date(form.starts).toISOString(), rules: form.rules }, 'Tournament created');
    if (id) navigate(`/tournaments/${id}`, { replace: true });
  };

  return (
    <div className="split">
      <form onSubmit={submit}>
        <h1>Host a tournament</h1>
        <div className="field"><label htmlFor="title">Title</label><input id="title" value={form.title} onChange={set('title')} required minLength={3} maxLength={60} placeholder="Winter chess cup" /></div>
        <div className="field"><label htmlFor="game">Game</label><select id="game" value={form.game} onChange={set('game')}>{GAMES.map((name) => <option key={name} value={name}>{gameName(name)}</option>)}</select></div>
        <fieldset className="choices"><legend>Most players</legend>{['4', '8', '16'].map((n) => <label key={n}><input type="radio" name="size" value={n} checked={form.size === n} onChange={set('size')} /><span>{n}</span></label>)}</fieldset>
        <div className="field-row">
          <div className="field"><label htmlFor="fee">Entry fee</label><input id="fee" type="number" min="0" max="500" step="1" required value={form.fee} onChange={set('fee')} /></div>
          <div className="field"><label htmlFor="prize">Prize you add</label><input id="prize" type="number" min="0" max={Math.min(5000, me.credits)} step="1" required value={form.prize} onChange={set('prize')} aria-describedby="prize-hint" /><p id="prize-hint" className="hint">You have {credits(me.credits)}.</p></div>
        </div>
        <div className="field"><label htmlFor="starts">Starts</label><input id="starts" type="datetime-local" required value={form.starts} onChange={set('starts')} /></div>
        <div className="field"><label htmlFor="rules">Rules and place (optional)</label><textarea id="rules" rows="3" maxLength={500} value={form.rules} onChange={set('rules')} /></div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row"><button className="button button-main" disabled={busy}>{busy ? 'Creating…' : 'Create tournament'}</button><button type="button" className="button" onClick={() => navigate(-1)}>Cancel</button></div>
      </form>
      <aside className="preview">
        <div className="board board-large"><Surface game={form.game} /><div className="pot"><strong>{(prize + fee * size).toLocaleString()}</strong><span>if it fills up</span></div></div>
        <p>The champion gets every entry fee plus the prize you add. As host you start the tournament and decide when players disagree or do not show up, so you cannot play in it.</p>
      </aside>
    </div>
  );
}
