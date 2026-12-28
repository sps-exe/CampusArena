import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { refreshMe, useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { replayFor } from '../lib/why';
import { gameName } from '../lib/games';
import { canSayWhoWon, coins, firstName, hasStarted, sideName, sideOf, until, when } from '../lib/format';
import Board from '../components/Board';
import Face from '../components/Face';
import Load from '../components/Load';
import Replay from '../components/Replay';
import Stands from '../components/Stands';
import Steps from '../components/Steps';

const QUICK = ['I am coming!', 'Where are you?', 'I am a bit late'];

function Chat({ match, meId, refresh }) {
  const [text, setText] = useState('');
  const { run, busy, error } = useAction(refresh);
  const list = useRef(null);
  const last = match.messages.at(-1)?.id;
  const others = match.players.filter((player) => player.id !== meId);
  useEffect(() => { list.current.scrollTop = list.current.scrollHeight; }, [last]);
  const send = async (body) => { if (body.trim() && await run('send_message', { match: match.id, body })) setText(''); };

  return (
    <section className="panel chat">
      <h2>{others.length === 1 ? `Talk to ${firstName(others[0])}` : 'Talk to the players'}</h2>
      <ol ref={list} tabIndex={0} aria-label="Messages">
        {match.messages.length === 0 && <li className="quiet">{others.length ? 'Say hello!' : 'You can talk here when someone joins.'}</li>}
        {match.messages.map((message) => <li key={message.id} className={message.player.id === meId ? 'mine' : ''}><Face player={message.player} /><p><strong className="sr">{message.player.name}: </strong>{message.body}</p></li>)}
      </ol>
      {error && <p className="error" role="alert">{error}</p>}
      {others.length > 0 && ['open', 'in_progress'].includes(match.status) && <div className="chips">{QUICK.map((words) => <button key={words} type="button" disabled={busy} onClick={() => send(words)}>{words}</button>)}</div>}
      <form onSubmit={(event) => { event.preventDefault(); send(text); }}><input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label="Message" placeholder="Write here" /><button className="button" disabled={busy || !text.trim()}>Send</button></form>
    </section>
  );
}

function WhoWon({ match, action, place, early, onBack }) {
  const [choosing, setChoosing] = useState(false);
  const sides = Array.from({ length: match.size / match.teamSize }, (_, i) => i + 1);
  const mine = match.votes.find((vote) => vote.team === match.myTeam);
  const others = match.votes.filter((vote) => vote.team !== match.myTeam);
  const other = others[0];
  const against = mine && others.filter((vote) => vote.pick !== mine.pick);
  const vote = async (pick) => { if (await action.run('vote_result', { match: match.id, pick })) setChoosing(false); };
  const we = match.teamSize > 1 ? 'We' : 'I';
  const theySay = (team, pick) => (pick === 0 ? 'We did not play' : pick === team ? `${we} won` : `${pick === match.myTeam ? (match.teamSize > 1 ? 'Your team' : 'You') : sideName(match, pick)} won`);
  const talk = match.teamSize > 1 ? 'say' : 'says';

  // Before the start nobody can have won. All that can be said is that the game will not happen.
  if (early) {
    const asked = others.find((vote) => vote.pick === 0);
    return (
      <>
        <h2>{mine ? 'You asked to call this game off' : asked ? `${sideName(match, asked.team)} ${talk}: “We will not play.” Is that right?` : 'Call this game off?'}</h2>
        <p className="lead">{mine ? 'Now the others must agree.' : 'Everyone gets their coins back when both sides agree.'} If you still want to play, just play, and say who won afterwards.</p>
        {!mine && <button type="button" className="button button-main button-big" disabled={action.busy} onClick={() => vote(0)}>Yes, call it off</button>}
        <button type="button" className="text-link" onClick={onBack}>Back to the game</button>
      </>
    );
  }
  if (sides.length === 2 && other && !mine && !choosing) return (
    <>
      <h2>{sideName(match, other.team)} {talk}: “{theySay(other.team, other.pick)}.” Is that right?</h2>
      <div className="answers"><button type="button" className="button button-main button-big" disabled={action.busy} onClick={() => vote(other.pick)}>Yes</button><button type="button" className="button button-big" onClick={() => setChoosing(true)}>No</button></div>
      <p className="quiet">If you say nothing until two days after the game time, their answer counts.</p>
    </>
  );
  if (mine && !choosing) return (
    <>
      <h2>{match.teamSize > 1 ? 'Your team said' : 'You said'}: “{theySay(match.myTeam, mine.pick)}.”</h2>
      {against.length > 0
        ? <><ul>{against.map((vote) => <li key={vote.team}>{sideName(match, vote.team)} {talk}: “{theySay(vote.team, vote.pick)}.”</li>)}</ul><p className="lead">Talk about it below. {sides.length === 2 ? 'When you both say the same' : 'When more than half of you say the same'}, the coins are given out. If you never agree, everyone gets their coins back after a week.</p></>
        : <p className="lead">Now {sides.length === 2 ? sideName(match, sides.find((team) => team !== match.myTeam)) : 'the others'} must say the same. If nobody answers until two days after the game time, your answer counts{sides.length > 2 && ' when one more player agrees'}.</p>}
      <button type="button" className="button" onClick={() => setChoosing(true)}>Change my answer</button>
    </>
  );
  return (
    <>
      <h2>Who won?</h2>
      {!choosing && place}
      <div className="pick-winner">{sides.map((team) => (
        <button key={team} type="button" disabled={action.busy} onClick={() => vote(team)}>
          <span className="faces">{sideOf(match, team).map((player) => <Face key={player.id} player={player} />)}</span>
          <strong>{team === match.myTeam ? (match.teamSize > 1 ? 'We won' : 'I won') : `${sideName(match, team)} won`}</strong>
        </button>
      ))}</div>
      <button type="button" className="text-link" disabled={action.busy} onClick={() => vote(0)}>We did not play. Give everyone their coins back.</button>
      {onBack && <button type="button" className="text-link" onClick={onBack}>We are still playing</button>}
    </>
  );
}

function Finished({ match }) {
  const again = `/matches/new?game=${encodeURIComponent(match.game)}`;
  if (match.status === 'cancelled') return <><h2>This game was called off</h2><p className="lead">Everyone got their coins back.</p><Link className="button button-main button-big" to="/matches">Find another game</Link></>;
  const prize = match.stake * match.size / match.teamSize;
  const won = match.myTeam === match.winningTeam;
  return (
    <>
      {prize > 0 && <div className="coin-rain" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <span key={i} className="coin" style={{ left: `${2 + i * 3.5}%`, animationDelay: `${(i * 5 % 11) / 10}s` }} />)}</div>}
      <span className="faces champion">{sideOf(match, match.winningTeam).map((player) => <Face key={player.id} player={player} />)}</span>
      <h2>{won ? 'You won!' : `${sideName(match, match.winningTeam)} won`}</h2>
      <p className="lead">{won ? (prize ? `${coins(prize)} are yours.` : 'Well played!') : match.myTeam ? 'Good game! Better luck next time.' : 'This game is over.'}</p>
      <Link className="button button-main button-big" to={again}>Play again</Link>
    </>
  );
}

/** One line that says where the coins of this game are now. */
function CoinsNow({ match }) {
  if (!match.stake || !match.myTeam) return null;
  const pot = match.stake * match.size;
  const text = {
    open: `Your ${coins(match.stake)} ${match.stake === 1 ? 'is' : 'are'} held for this game. You get them back if not enough players join.`,
    in_progress: `${coins(pot)} are held. They go to the winner when ${match.size === match.teamSize * 2 ? 'both sides' : 'more than half of you'} say the same.`,
    completed: match.myTeam === match.winningTeam ? '' : `Your ${coins(match.stake)} went to ${sideName(match, match.winningTeam)}.`
  }[match.status];
  return text && <p className="coins-now"><span className="coin" aria-hidden="true" /><span>{text} <Link to={match.status === 'in_progress' ? '/how?story=both' : match.status === 'open' ? '/how?story=nobody' : '/how'}>Why?</Link></span></p>;
}

export default function Match() {
  const { id } = useParams();
  const me = useSession((s) => s.me);
  const lastAction = useSession((s) => s.replay);
  const data = useData('get_match', { match: id }, 4000);
  const action = useAction(data.refresh);
  const [played, setPlayed] = useState(null); // null: not pressed, false: closed again
  const status = data.data?.status;
  const panel = useRef(null);
  useEffect(() => { if (status) refreshMe().catch(() => {}); }, [status]); // the prize shows up in the top bar at once
  useEffect(() => { if (document.activeElement === document.body) panel.current?.focus({ preventScroll: true }); }, [status, played]);

  return (
    <Load from={data} missing="This game does not exist." back="/matches">{(match) => {
      const meId = me.id;
      const replay = replayFor(lastAction, match);
      const over = match.status === 'completed' || match.status === 'cancelled';
      const missing = match.size - match.players.length;
      const early = !canSayWhoWon(match);
      const askNow = match.status === 'in_progress' && match.myTeam && (early ? played ?? match.votes.length > 0 : played || match.votes.length > 0 || hasStarted(match));
      const step = over ? 3 : askNow ? 2 : match.status === 'in_progress' ? 1 : 0;
      const hosting = match.host.id === me.id;
      const join = (side) => action.run('join_match', { match: id, side });
      const short = match.stake - me.credits;
      const place = <ul className="facts"><li><strong>When</strong><span>{when(match.startsAt)}{!over && (until(match.startsAt) ? `, ${until(match.startsAt)}` : match.status === 'open' && '. This time has passed: the game closes a day after it')}</span></li><li><strong>Where</strong>{match.rules || (!match.myTeam ? 'Join first, then ask in the messages' : match.host.id === meId ? 'Tell them in the messages below' : 'Ask in the messages below')}</li></ul>;

      return (
        <>
          <Link className="button button-small" to="/matches">Back</Link>
          <h1 className={`match-title${match.game === 'Custom' && match.title.length > 24 ? ' long' : ''}`}>{match.game === 'Custom' ? match.title : gameName(match.game)}</h1>
          {match.myTeam && match.status !== 'cancelled' && <Steps steps={['Players join', 'You play', 'Say who won']} current={step} />}
          <div className="match-page">
            <Stands cheer={match.status === 'completed'}><Board {...match} large meId={me.id} busy={action.busy} onJoin={match.status === 'open' && !match.myTeam && short <= 0 ? join : undefined} /></Stands>
            <section className="panel what-now" ref={panel} tabIndex={-1} aria-live="polite">
              {over ? <Finished match={match} />
                : askNow ? <WhoWon match={match} action={action} place={place} early={early} onBack={early || (played && !match.votes.length) ? () => setPlayed(false) : null} />
                : match.status === 'in_progress' ? (match.myTeam
                  ? <><h2>Everyone is here. {early ? 'See you there!' : 'Go and play!'}</h2>{place}{early
                    ? <><p className="lead">You can say who won from the game time.</p><button type="button" className="text-link" onClick={() => setPlayed(true)}>We will not play. Call it off.</button></>
                    : <button type="button" className="button button-main button-big" onClick={() => setPlayed(true)}>We finished playing</button>}</>
                  : <><h2>This game is full</h2><Link className="button button-main button-big" to="/matches">Find another game</Link></>)
                : match.myTeam
                  ? <><h2>Waiting for {missing} more {missing === 1 ? 'player' : 'players'}…</h2><p className="lead">You can close this page. The bell tells you when someone joins.</p>{place}
                    <button type="button" className="text-link" disabled={action.busy} onClick={() => window.confirm(hosting ? 'Stop this game? Everyone gets their coins back.' : 'Leave this game? You get your coins back.') && action.run('leave_match', { match: id })}>{hosting ? 'Stop this game' : 'Leave this game'}</button></>
                  : <><h2>{firstName(match.host)} wants to play with you</h2>{place}
                    {short > 0 ? <p className="lead">You need {coins(match.stake)} for this game. You have {coins(me.credits)}. <Link to="/wallet">How do I get coins?</Link></p>
                      : <><p className="lead">{match.stake ? `You put in ${coins(match.stake)}. The winner gets ${coins(match.stake * match.size / match.teamSize)}.` : 'It is free, just for fun.'}</p>
                        <button type="button" className="button button-main button-big" disabled={action.busy} aria-busy={action.busy} onClick={() => join()}>{match.stake ? `Play for ${coins(match.stake)}` : 'Play'}</button></>}</>}
              {action.error && <p className="error" role="alert">{action.error}</p>}
              {replay ? <Replay key={replay.title} replay={replay} /> : <CoinsNow match={match} />}
            </section>
          </div>
          <div className="split">
            {match.messages && <Chat match={match} meId={me.id} refresh={data.refresh} />}
            <section className="panel"><h2>Players</h2><ul className="people">{match.players.map((player) => <li key={player.id}><Face player={player} /><p><Link to={`/players/${player.id}`}>{player.name}</Link><span>{player.college}</span></p></li>)}</ul></section>
          </div>
        </>
      );
    }}</Load>
  );
}
