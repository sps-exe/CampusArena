import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { logOut, useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { GAMES, gameName } from '../lib/games';
import { winRate } from '../lib/format';
import Face from '../components/Face';
import Load from '../components/Load';
import MatchCard from '../components/MatchCard';
import Surface from '../components/Surface';
import Trophy from '../components/Trophy';

function EditProfile({ me, onDone, refresh }) {
  const { run, busy, error } = useAction(refresh);
  const submit = async (event) => {
    event.preventDefault();
    const { name, college } = Object.fromEntries(new FormData(event.currentTarget));
    if (await run('update_profile', { new_name: name, new_college: college }, 'Saved')) onDone();
  };
  return (
    <form className="panel" onSubmit={submit}>
      <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" defaultValue={me.name} autoFocus required minLength={2} maxLength={40} /></div>
      <div className="field"><label htmlFor="college">College</label><input id="college" name="college" defaultValue={me.college} required minLength={2} maxLength={60} /></div>
      <p className="hint">Your email, {me.email}, is only visible to you.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row"><button className="button button-main" disabled={busy}>Save</button><button type="button" className="button" onClick={onDone}>Cancel</button></div>
    </form>
  );
}

export default function Player() {
  const { id } = useParams();
  const me = useSession((s) => s.me);
  const navigate = useNavigate();
  const data = useData('get_player', { player: id }, 30_000);
  const [editing, setEditing] = useState(false);
  const isMe = id === me.id;
  const heading = useRef(null);
  const doneEditing = () => { setEditing(false); heading.current.focus(); };

  return (
    <Load from={data} missing="This player does not exist." back="/leaderboard">{(player) => (
      <>
        <div className="player-head">
          <Face player={player} />
          <div><h1 ref={heading} tabIndex={-1}>{player.name}</h1><p>{player.college}. Playing since {new Date(player.joinedAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}.</p></div>
          {isMe && !editing && <div className="row"><button type="button" className="button" onClick={() => setEditing(true)}>Change my name</button><button type="button" className="button" onClick={async () => { await logOut(); navigate('/'); }}>Log out</button></div>}
        </div>
        {isMe && editing && <EditProfile me={me} refresh={data.refresh} onDone={doneEditing} />}
        <dl className="record">
          <div><dt>Games won</dt><dd>{player.won}</dd></div><div><dt>Games played</dt><dd>{player.played}</dd></div>
          <div><dt>Win rate</dt><dd>{winRate(player.won, player.played)}</dd></div><div><dt>Cups won</dt><dd>{player.cups}</dd></div>
        </dl>
        {player.trophies?.length > 0 && <section><h2>Cups won</h2><ul className="trophies">{player.trophies.map((cup) => <li key={cup.id}><Link to={`/tournaments/${cup.id}`}><Trophy /><span><strong>{cup.title}</strong>{gameName(cup.game)}</span></Link></li>)}</ul></section>}
        {player.matches.length > 0 && <section><h2>Plays</h2><ul className="plays">{GAMES.filter((game) => player.plays?.[game]).map((game) => <li key={game}><Surface game={game} /><strong>{gameName(game)}</strong><span>{player.plays[game]} {player.plays[game] === 1 ? 'game' : 'games'}</span></li>)}</ul></section>}
        <section><h2>Last games</h2>{player.matches.length
          ? <div className="cards">{player.matches.map((match) => <MatchCard key={match.id} match={match} meId={me.id} title={gameName(match.game)} note={match.players.find((p) => p.id === id).team === match.winningTeam ? 'Won' : 'Lost'} />)}</div>
          : <div className="empty"><p>No finished games yet.</p></div>}</section>
      </>
    )}</Load>
  );
}
