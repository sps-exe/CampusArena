import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { refreshMe, useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { replayFor } from '../lib/why';
import { gameName } from '../lib/games';
import { coins, firstName, when } from '../lib/format';
import Face from '../components/Face';
import Load from '../components/Load';
import Replay from '../components/Replay';
import Prize from '../components/Prize';
import Stands from '../components/Stands';
import Steps from '../components/Steps';
import Surface from '../components/Surface';

const roundName = (round, rounds) => ['Final', 'Semi-finals', 'Quarter-finals'][rounds - round] ?? `Round ${round}`;

function Pair({ game, meId, busy, votes, answers, onPick }) {
  const said = [[game.player1, game.vote1], [game.player2, game.vote2]].filter(([, vote]) => vote)
    .map(([player, vote]) => `${firstName(player)} says ${vote === player.id ? '“I won”' : '“I lost”'}`);
  return <>{answers && <p className="lead">{said.length ? `${said.join('. ')}.` : 'No answers yet.'}</p>}<div className="pick-winner">{[game.player1, game.player2].map((player) => (
    <button key={player.id} type="button" disabled={busy} aria-pressed={votes === player.id} onClick={() => onPick(game, player)}>
      <span className="faces"><Face player={player} /></span><strong>{player.id === meId ? 'I won' : `${player.name} won`}</strong>
    </button>
  ))}</div></>;
}

function MyGame({ game, meId, busy, onPick }) {
  const first = game.player1.id === meId;
  const other = first ? game.player2 : game.player1;
  const mine = first ? game.vote1 : game.vote2;
  const theirs = first ? game.vote2 : game.vote1;
  return (
    <>
      <h2>{mine ? (theirs ? 'You two do not agree' : `Now ${firstName(other)} must say the same`) : `Play against ${firstName(other)}. Who won?`}</h2>
      {mine && theirs && <p className="lead">The referee will decide. You can also change your answer.</p>}
      <Pair game={game} meId={meId} busy={busy} votes={mine} onPick={onPick} />
    </>
  );
}

export default function Tournament() {
  const { id } = useParams();
  const me = useSession((s) => s.me);
  const lastAction = useSession((s) => s.replay);
  const data = useData('get_tournament', { cup: id }, 5000);
  const { run, busy, error } = useAction(data.refresh);
  const status = data.data?.status;
  useEffect(() => { if (status) refreshMe().catch(() => {}); }, [status]);
  const pick = (game, player) => run('report_game', { cup: id, round_: game.round, slot_: game.slot, winner_: player.id });

  return (
    <Load from={data} missing="This cup does not exist." back="/tournaments">{(cup) => {
      const hosting = cup.host.id === me.id;
      const replay = replayFor(lastAction, cup);
      const playing = cup.players.some((player) => player.id === me.id);
      const rounds = Math.max(0, ...cup.games.map((game) => game.round));
      const prize = cup.prize + cup.fee * cup.players.length;
      const ready = cup.games.filter((game) => !game.winner && game.player1 && game.player2);
      const mine = ready.find((game) => [game.player1.id, game.player2.id].includes(me.id));
      const lost = playing && cup.games.some((game) => game.winner && game.winner !== me.id && [game.player1?.id, game.player2?.id].includes(me.id));
      const step = cup.status === 'completed' ? 3 : cup.status === 'live' ? 1 : 0;
      const leave = () => window.confirm(hosting ? 'Stop this cup? Everyone gets their coins back.' : 'Leave this cup? You get your coins back.') && run('leave_tournament', { cup: id });

      return (
        <>
          <Link className="button button-small" to="/tournaments">Back</Link>
          <h1 className={`match-title${cup.title.length > 24 ? ' long' : ''}`}>{cup.title}</h1>
          <p className="lead">{gameName(cup.game)}. {when(cup.startsAt)}{cup.rules && `. ${cup.rules}`}</p>
          {cup.status !== 'cancelled' && <Steps steps={['Players join', 'Play your games', 'The winner gets the prize']} current={step} />}
          <div className="match-page">
            <Stands cheer={cup.status === 'completed'}><div className="board board-large"><Surface game={cup.game} /><Prize amount={prize} gone={cup.status === 'completed'} /></div></Stands>
            <section className="panel what-now">
              {cup.status === 'cancelled' && <><h2>This cup was called off</h2><p className="lead">Everyone got their coins back.</p></>}
              {cup.winner && <div className="champion-box"><span className="faces champion"><Face player={cup.winner} /></span><h2>{cup.winner.id === me.id ? 'You won the cup!' : `${cup.winner.name} won the cup!`}</h2>{prize > 0 && <p className="lead">The prize was {coins(prize)}.</p>}</div>}
              {cup.status === 'live' && (mine ? <MyGame game={mine} meId={me.id} busy={busy} onPick={pick} />
                : hosting ? <><h2>You are the referee</h2><p className="lead">{ready.length ? 'Players say who won. If they do not agree or do not come, you choose here:' : 'All good. Nothing to do now.'}</p>{ready.map((game) => <Pair key={`${game.round}-${game.slot}`} answers game={game} meId={me.id} busy={busy} onPick={(g, player) => window.confirm(`Is ${player.name} the winner? You cannot change this later.`) && pick(g, player)} />)}</>
                : <h2>{lost ? 'You are out. Well played!' : playing ? 'Wait for your next game' : 'This cup is being played'}</h2>)}
              {cup.status === 'upcoming' && (hosting
                ? <><h2>{cup.players.length < 2 ? 'Waiting for players…' : `${cup.players.length} players are here`}</h2><p className="lead">{cup.players.length < 2 ? 'You need at least 2 players to start.' : 'Start when everyone is here.'}</p>
                  <button type="button" className="button button-main button-big" disabled={busy || cup.players.length < 2} onClick={() => run('start_tournament', { cup: id })}>Start the games</button><button type="button" className="text-link" onClick={leave}>Stop this cup</button></>
                : playing ? <><h2>You are in!</h2><p className="lead">{cup.players.length} of {cup.size} players are here. The bell tells you when it starts.</p><button type="button" className="text-link" onClick={leave}>Leave this cup</button></>
                : cup.players.length >= cup.size ? <h2>This cup is full</h2>
                : <><h2>Do you want to play?</h2><p className="lead">{cup.fee ? `You put in ${coins(cup.fee)}. ` : 'It is free. '}Win every game and all the coins are yours.</p>
                  {me.credits < cup.fee ? <p className="lead">You have only {coins(me.credits)}. <Link to="/wallet">How do I get coins?</Link></p> : <button type="button" className="button button-main button-big" disabled={busy} onClick={() => run('join_tournament', { cup: id })}>{cup.fee ? `Join for ${coins(cup.fee)}` : 'Join'}</button>}</>)}
              {error && <p className="error" role="alert">{error}</p>}
              {replay && <Replay key={replay.title} replay={replay} />}
            </section>
          </div>

          {rounds > 0 && <section><h2>Who plays who</h2><div className="bracket" tabIndex={0} role="region" aria-label="Who plays who">{Array.from({ length: rounds }, (_, i) => i + 1).map((round) => (
            <div key={round} className="round"><h3>{roundName(round, rounds)}</h3><div>{cup.games.filter((game) => game.round === round).map((game) => (
              <div key={game.slot} className="tie"><div className={`game${[game.player1?.id, game.player2?.id].includes(me.id) ? ' game-mine' : ''}`}>{[game.player1, game.player2].map((player, i) => {
                const won = player && game.winner === player.id;
                return <p key={i} className={player ? (won ? 'won' : game.winner ? 'lost' : '') : 'nobody'}>{player ? <><Face player={player} mood={game.winner && !won ? 'sad' : 'happy'} />{player.id === me.id ? 'You' : player.name}{won && <span className="sr"> won</span>}</> : game.winner ? 'Nobody, free win' : '?'}</p>;
              })}</div></div>
            ))}</div></div>
          ))}</div></section>}

          <section className="panel"><h2>Players</h2>{cup.players.length ? <ul className="people people-wide">{cup.players.map((player) => <li key={player.id}><Face player={player} /><p><Link to={`/players/${player.id}`}>{player.name}</Link><span>{player.college}</span></p></li>)}</ul> : <p>Nobody yet.</p>}
            <p className="quiet">Referee: <Link to={`/players/${cup.host.id}`}>{hosting ? 'you' : cup.host.name}</Link></p></section>
        </>
      );
    }}</Load>
  );
}
