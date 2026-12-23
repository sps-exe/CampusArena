import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { logOut, useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { initials } from '../lib/format';
import Load from '../components/Load';
import MatchCard from '../components/MatchCard';

function EditProfile({ me, onDone, refresh }) {
  const { run, busy, error } = useAction(refresh);
  const submit = async (event) => {
    event.preventDefault();
    const { name, college } = Object.fromEntries(new FormData(event.currentTarget));
    if (await run('update_profile', { new_name: name, new_college: college }, 'Profile saved')) onDone();
  };
  return (
    <form className="panel" onSubmit={submit}>
      <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" defaultValue={me.name} autoFocus required minLength={2} maxLength={40} /></div>
      <div className="field"><label htmlFor="college">College</label><input id="college" name="college" defaultValue={me.college} required minLength={2} maxLength={60} /></div>
      <p className="hint">Your email, {me.email}, is only visible to you.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row"><button className="button button-main" disabled={busy}>Save profile</button><button type="button" className="button" onClick={onDone}>Cancel</button></div>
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
    <Load from={data} missing="This player does not exist.">{(player) => (
      <>
        <div className="player-head">
          <span className="disc disc-big" aria-hidden="true">{initials(player.name)}</span>
          <div><h1 ref={heading} tabIndex={-1}>{player.name}</h1><p>{player.college}. Playing since {new Date(player.joinedAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}.</p></div>
          {isMe && !editing && <div className="row"><button type="button" className="button" onClick={() => setEditing(true)}>Edit profile</button><button type="button" className="button" onClick={async () => { await logOut(); navigate('/'); }}>Log out</button></div>}
        </div>
        {isMe && editing && <EditProfile me={me} refresh={data.refresh} onDone={doneEditing} />}
        <dl className="record">
          <div><dt>Matches won</dt><dd>{player.won}</dd></div><div><dt>Matches played</dt><dd>{player.played}</dd></div>
          <div><dt>Win rate</dt><dd>{player.played ? `${Math.round(player.won / player.played * 100)}%` : 'None yet'}</dd></div><div><dt>Tournaments won</dt><dd>{player.cups}</dd></div>
        </dl>
        <section><h2>Last matches</h2>{player.matches.length
          ? <div className="cards">{player.matches.map((match) => <MatchCard key={match.id} match={match} meId={me.id} note={match.players.find((p) => p.id === id).team === match.winningTeam ? 'Won' : 'Lost'} />)}</div>
          : <div className="empty"><p>No finished matches yet.</p></div>}</section>
      </>
    )}</Load>
  );
}
