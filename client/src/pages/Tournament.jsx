import { Link, useParams } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { gameName } from '../lib/games';
import { credits, when } from '../lib/format';
import Load from '../components/Load';
import Surface from '../components/Surface';

function roundName(round, rounds) {
  return ['Final', 'Semi-finals', 'Quarter-finals'][rounds - round] ?? `Round ${round}`;
}

function Game({ game, meId, hosting, busy, onPick }) {
  const both = game.player1 && game.player2;
  const mine = game.player1?.id === meId || game.player2?.id === meId;
  const canPick = both && !game.winner && (mine || hosting);
  const myVote = game.player1?.id === meId ? game.vote1 : game.player2?.id === meId ? game.vote2 : null;
  const theirs = game.player1?.id === meId ? game.vote2 : game.vote1;
  let hint = '';
  if (canPick && hosting) hint = game.vote1 && game.vote2 ? 'They disagree. Choose the winner.' : 'You can choose the winner.';
  else if (canPick) hint = myVote && theirs ? 'Your answers differ. The host will decide.' : myVote ? 'Waiting for the other player.' : theirs ? 'Your opponent answered. Who won?' : 'Who won?';

  return (
    <div className={`game${mine ? ' game-mine' : ''}`}>
      {[game.player1, game.player2].map((player, i) => {
        const text = player ? (player.id === meId ? 'You' : player.name) : game.winner ? 'No opponent' : 'To be decided';
        const state = game.winner && player ? (game.winner === player.id ? 'won' : 'lost') : player ? '' : 'nobody';
        return canPick
          ? <button key={i} type="button" disabled={busy} aria-pressed={myVote === player.id} onClick={() => onPick(game, player)}>{text}</button>
          : <p key={i} className={state}>{text}{state === 'won' && <span className="sr"> won</span>}</p>;
      })}
      {hint && <small>{hint}</small>}
    </div>
  );
}

export default function Tournament() {
  const { id } = useParams();
  const me = useSession((s) => s.me);
  const data = useData('get_tournament', { cup: id }, 5000);
  const { run, busy, error } = useAction(data.refresh);

  return (
    <Load from={data} missing="This tournament does not exist.">{(cup) => {
      const hosting = cup.host.id === me.id;
      const playing = cup.players.some((player) => player.id === me.id);
      const rounds = Math.max(0, ...cup.games.map((game) => game.round));
      const pot = cup.prize + cup.fee * cup.players.length;
      return (
        <>
          <Link className="back" to="/tournaments">All tournaments</Link>
          <div className="cup-banner"><Surface game={cup.game} />{pot > 0 && <div className="pot"><strong>{pot.toLocaleString()}</strong><span>prize</span></div>}</div>
          <div className="page-head">
            <div><h1>{cup.title}</h1><p>{gameName(cup.game)}, knockout. {when(cup.startsAt)}. Hosted by <Link to={`/players/${cup.host.id}`}>{hosting ? 'you' : cup.host.name}</Link>.</p></div>
            {cup.status === 'upcoming' && <div className="row">
              {hosting && <button type="button" className="button button-main" disabled={busy || cup.players.length < 2} onClick={() => run('start_tournament', { cup: id }, 'The bracket is drawn')}>Start the tournament</button>}
              {(hosting || playing) && <button type="button" className="button" disabled={busy} onClick={() => window.confirm(hosting ? 'Cancel this tournament? All credits are returned.' : 'Leave this tournament? You get your fee back.') && run('leave_tournament', { cup: id }, hosting ? 'Tournament cancelled and credits returned' : 'You left and got your fee back')}>{hosting ? 'Cancel tournament' : 'Leave'}</button>}
              {!hosting && !playing && <button type="button" className="button button-main" disabled={busy || cup.players.length >= cup.size} onClick={() => run('join_tournament', { cup: id }, 'You are signed up')}>{cup.players.length >= cup.size ? 'Full' : cup.fee ? `Sign up for ${credits(cup.fee)}` : 'Sign up for free'}</button>}
            </div>}
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          {cup.status === 'cancelled' && <p className="outcome" role="status">Called off. All credits were returned.</p>}
          {cup.winner && <p className="outcome" role="status">{cup.winner.id === me.id ? 'You are the champion' : `${cup.winner.name} is the champion`}{pot > 0 && ` and won ${credits(pot)}`}.</p>}
          {cup.status === 'upcoming' && <p className="outcome">{hosting && cup.players.length < 2 ? 'You can start once two players have signed up.' : `${cup.players.length} of ${cup.size} places taken. The bracket is drawn when the host starts.`}</p>}

          {rounds > 0 && <section><h2>Bracket</h2><div className="bracket" tabIndex={0} role="region" aria-label="Bracket">{Array.from({ length: rounds }, (_, i) => i + 1).map((round) => (
            <div key={round} className="round"><h3>{roundName(round, rounds)}</h3><div>{cup.games.filter((game) => game.round === round).map((game) => (
              <Game key={game.slot} game={game} meId={me.id} hosting={hosting} busy={busy} onPick={(g, player) => run('report_game', { cup: id, round_: g.round, slot_: g.slot, winner_: player.id })} />
            ))}</div></div>
          ))}</div></section>}

          <div className="split split-even">
            <section className="panel"><h2>Players</h2>{cup.players.length ? <ul className="people">{cup.players.map((player) => <li key={player.id}><Link to={`/players/${player.id}`}>{player.name}</Link><span>{player.college}</span></li>)}</ul> : <p>Nobody has signed up yet.</p>}</section>
            <section className="panel"><h2>Rules and place</h2><p className="rules">{cup.rules || 'The host did not add any rules.'}</p></section>
          </div>
        </>
      );
    }}</Load>
  );
}
