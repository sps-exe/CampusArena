import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useData } from '../lib/useData';
import { GAMES, gameName } from '../lib/games';
import { firstName, hasStarted, matches as found, when } from '../lib/format';
import CampusNow from '../components/CampusNow';
import HowItWorks from '../components/HowItWorks';
import Load from '../components/Load';
import MatchCard from '../components/MatchCard';
import Search from '../components/Search';
import Surface from '../components/Surface';

function whatNow(match) {
  if (match.status === 'open' && hasStarted(match)) return { note: 'Its time has passed. Nobody joined yet', action: 'See the game' };
  if (match.status === 'open') return { note: `Waiting for ${match.size - match.players.length} more ${match.size - match.players.length === 1 ? 'player' : 'players'}`, action: 'See the game' };
  if (!hasStarted(match)) return { note: `Everyone is here! Game time: ${when(match.startsAt)}`, action: 'See the game' };
  return { note: 'Did you play? Say who won!', action: 'Say who won' };
}

const FEW = 6;

function OpenGames({ open, meId }) {
  const [typed, setTyped] = useState('');
  const [all, setAll] = useState(false);
  const fitting = open.filter((match) => found(typed, match.title, match.game, match.rules, ...match.players.flatMap(({ name, college }) => [name, college])));
  return (
    <section><div className="page-head"><h2>Or join one of these</h2><Search value={typed} onChange={setTyped} label="Find a game, player or place" /></div>
      {fitting.length ? <div className="cards">{fitting.slice(0, all ? undefined : FEW).map((match) => <MatchCard key={match.id} match={match} meId={meId} action="Play" />)}</div>
        : <div className="empty"><p>No open game fits “{typed.trim()}”.</p><button type="button" className="button" onClick={() => setTyped('')}>Show all games</button></div>}
      {!all && fitting.length > FEW && <p className="more"><button type="button" className="button" onClick={() => setAll(true)}>Show {fitting.length - FEW} more</button></p>}</section>
  );
}

function OneGame({ game, open, meId }) {
  return (
    <>
      <Link className="button button-small" to="/matches">Back</Link>
      <div className="page-head"><h1>{gameName(game)}</h1></div>
      {open.length > 0 && <><h2>{open.length === 1 ? 'Someone is waiting for you' : `${open.length} players are waiting for you`}</h2>
        <div className="cards">{open.map((match) => <MatchCard key={match.id} match={match} meId={meId} action="Play" />)}</div></>}
      <div className="empty"><p>{open.length ? 'None of these?' : 'Nobody is waiting right now. Start a game and others can join you!'}</p>
        <Link className="button button-main button-big" to={`/matches/new?game=${encodeURIComponent(game)}`}>Start my own game</Link></div>
    </>
  );
}

export default function Matches() {
  const me = useSession((s) => s.me);
  const matches = useData('list_matches');
  const [params] = useSearchParams();
  const game = GAMES.includes(params.get('game')) ? params.get('game') : null;

  return (
    <Load from={matches}>{(all) => {
      const mine = all.filter((match) => match.players.some((player) => player.id === me.id));
      const open = all.filter((match) => match.status === 'open' && !mine.includes(match));
      if (game) return <OneGame game={game} open={open.filter((match) => match.game === game)} meId={me.id} />;
      return (
        <>
          {mine.length > 0 && <section><h2>Your games</h2><div className="cards">{mine.map((match) => <MatchCard key={match.id} match={match} meId={me.id} title={match.game === 'Custom' ? match.title : `${gameName(match.game)}${match.host.id === me.id ? '' : ` with ${firstName(match.host)}`}`} {...whatNow(match)} />)}</div></section>}
          <section>
            <h1>Hi {firstName(me)}! What do you want to play?</h1>
            <div className="tiles">{GAMES.map((name) => {
              const waiting = open.filter((match) => match.game === name).length;
              return <Link key={name} className="tile" to={`/matches?game=${encodeURIComponent(name)}`}><Surface game={name} /><strong>{gameName(name)}</strong><span className={waiting ? 'waiting' : ''}>{waiting ? `${waiting} waiting` : 'Start a game'}</span></Link>;
            })}</div>
          </section>
          {me.played === 0 && mine.length === 0 && <section className="panel"><h2>New here? It is this easy</h2><HowItWorks /></section>}
          {open.length > 0 && <OpenGames open={open} meId={me.id} />}
          <CampusNow />
        </>
      );
    }}</Load>
  );
}
