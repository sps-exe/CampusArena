import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { formatName, gameName } from '../lib/games';
import { credits, sideName, when } from '../lib/format';
import Board from '../components/Board';
import Load from '../components/Load';

function Chat({ match, meId, refresh }) {
  const [text, setText] = useState('');
  const { run, busy, error } = useAction(refresh);
  const list = useRef(null);
  const last = match.messages.at(-1)?.id;
  useEffect(() => { list.current.scrollTop = list.current.scrollHeight; }, [last]);

  const send = async (event) => {
    event.preventDefault();
    if (text.trim() && await run('send_message', { match: match.id, body: text })) setText('');
  };
  return (
    <section className="panel chat">
      <h2>Match chat</h2>
      <ol ref={list} tabIndex={0} aria-label="Messages">
        {match.messages.length === 0 && <li className="quiet">Only the players in this match can read this. Agree on where and when.</li>}
        {match.messages.map((message) => (
          <li key={message.id} className={message.player.id === meId ? 'mine' : ''}>
            <p>{message.body}</p><span>{message.player.id === meId ? 'You' : message.player.name}, {when(message.at)}</span>
          </li>
        ))}
      </ol>
      {error && <p className="error" role="alert">{error}</p>}
      <form onSubmit={send}><input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label="Message" placeholder="Write a message" /><button className="button" disabled={busy || !text.trim()}>Send</button></form>
    </section>
  );
}

function Result({ match, action }) {
  const sides = match.size / match.teamSize;
  const teams = Array.from({ length: sides }, (_, i) => i + 1);
  const mine = match.votes.find((vote) => vote.team === match.myTeam);
  const others = match.votes.filter((vote) => vote.team !== match.myTeam);
  const name = (team) => (team === 0 ? 'nobody, call it off' : team === match.myTeam ? (match.teamSize > 1 ? 'your side' : 'you') : sideName(match, team));
  const vote = (pick) => action.run('vote_result', { match: match.id, pick });

  return (
    <section className="panel result">
      <h2>Who won?</h2>
      <p>{sides === 2 ? 'The pot is paid when both sides give the same answer.' : 'The pot is paid when more than half of the players give the same answer.'} Answers that nobody disputes count after two days.</p>
      <div className="answers">
        {teams.map((team) => <button key={team} type="button" className="button" aria-pressed={mine?.pick === team} disabled={action.busy} onClick={() => vote(team)}>{team === match.myTeam ? (match.teamSize > 1 ? 'We won' : 'I won') : `${sideName(match, team)} won`}</button>)}
        <button type="button" className="button" aria-pressed={mine?.pick === 0} disabled={action.busy} onClick={() => vote(0)}>Call it off, return the stakes</button>
      </div>
      {others.map((vote_) => <p key={vote_.team} className={mine && mine.pick !== vote_.pick ? 'warning' : ''}>{sideName(match, vote_.team)} answered: {name(vote_.pick)}.{mine && mine.pick !== vote_.pick && ' You disagree. Talk it over in the chat and change an answer.'}</p>)}
      {mine && !others.length && <p role="status">Your answer: {name(mine.pick)}. Waiting for {sides === 2 ? 'the other side' : 'the others'}.</p>}
    </section>
  );
}

function outcome(match, meId) {
  if (match.status === 'cancelled') return 'Called off. Every stake was returned.';
  const won = match.players.find((player) => player.id === meId)?.team === match.winningTeam;
  const prize = match.stake * match.size / match.teamSize;
  if (match.myTeam) return won ? `You won${prize ? ` ${credits(prize)}` : ''}.` : `${sideName(match, match.winningTeam)} won this one.`;
  return `${sideName(match, match.winningTeam)} won.`;
}

export default function Match() {
  const { id } = useParams();
  const me = useSession((s) => s.me);
  const data = useData('get_match', { match: id }, 4000);
  const action = useAction(data.refresh);

  return (
    <Load from={data} missing="This match does not exist.">{(match) => {
      const over = match.status === 'completed' || match.status === 'cancelled';
      const hosting = match.host.id === me.id;
      return (
        <>
          <Link className="back" to="/matches">All matches</Link>
          <Board {...match} large meId={me.id} busy={action.busy} onJoin={match.status === 'open' && !match.myTeam ? (side) => action.run('join_match', { match: id, side }, 'You are in') : undefined} />
          <div className="page-head">
            <div><h1>{match.title}</h1><p>{gameName(match.game)}, {formatName(match)}. {when(match.startsAt)}.</p></div>
            {match.status === 'open' && match.myTeam && <button type="button" className="button" disabled={action.busy} onClick={() => window.confirm(hosting ? 'Cancel this match? Every stake is returned.' : 'Leave this match? You get your stake back.') && action.run('leave_match', { match: id }, hosting ? 'Match cancelled and stakes returned' : 'You left and got your stake back')}>{hosting ? 'Cancel match' : 'Leave match'}</button>}
            {match.status === 'open' && !match.myTeam && <button type="button" className="button button-main" disabled={action.busy} onClick={() => action.run('join_match', { match: id }, 'You are in')}>{match.stake ? `Join for ${credits(match.stake)}` : 'Join for free'}</button>}
          </div>
          {action.error && <p className="error" role="alert">{action.error}</p>}
          {over && <p className="outcome" role="status">{outcome(match, me.id)}</p>}
          {match.status === 'open' && match.myTeam && <p className="outcome">Waiting for {match.size - match.players.length} more {match.size - match.players.length === 1 ? 'player' : 'players'}.</p>}
          <div className="split split-even">
            <div>
              {match.status === 'in_progress' && match.myTeam && <Result match={match} action={action} />}
              <section className="panel"><h2>Rules and place</h2><p className="rules">{match.rules || 'The host did not add any rules. Settle them before you start.'}</p></section>
              <section className="panel"><h2>Players</h2><ul className="people">{match.players.map((player) => <li key={player.id}><Link to={`/players/${player.id}`}>{player.name}</Link><span>{player.college}{player.id === match.host.id && ', host'}</span></li>)}</ul></section>
            </div>
            {match.messages && <Chat match={match} meId={me.id} refresh={data.refresh} />}
          </div>
        </>
      );
    }}</Load>
  );
}
