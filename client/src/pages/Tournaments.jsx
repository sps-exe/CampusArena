import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useData } from '../lib/useData';
import { GAMES, gameName } from '../lib/games';
import { coins, matches as found, when } from '../lib/format';
import Load from '../components/Load';
import Prize from '../components/Prize';
import Search from '../components/Search';
import Surface from '../components/Surface';
import Trophy from '../components/Trophy';

const GROUPS = [['mine', 'Your cups'], ['upcoming', 'You can join these'], ['live', 'Being played now'], ['completed', 'Finished']];

export default function Tournaments() {
  const me = useSession((s) => s.me);
  const cups = useData('list_tournaments');
  const [typed, setTyped] = useState('');
  const [game, setGame] = useState('');
  const fits = (cup) => (!game || cup.game === game) && found(typed, cup.title, cup.game, cup.host.name, ...cup.players.map(({ name }) => name));
  return (
    <>
      <div className="page-head"><div><h1>Cups</h1><p className="lead">Many players. Win every game and you win the cup!</p></div><Link className="button button-main" to="/tournaments/new">Start a cup</Link></div>
      <Load from={cups}>{(all) => all.length === 0
        ? <div className="empty"><p>There are no cups yet. Start the first one!</p></div>
        : <>{all.length > 1 && <div className="filters"><Search value={typed} onChange={setTyped} label="Find a cup or player" />
          <select value={game} onChange={(e) => setGame(e.target.value)} aria-label="Game"><option value="">All games</option>{GAMES.map((name) => <option key={name} value={name}>{gameName(name)}</option>)}</select></div>}
        {!all.some(fits) && <div className="empty"><p>No cup fits this.</p><button type="button" className="button" onClick={() => { setTyped(''); setGame(''); }}>Show all cups</button></div>}
        {GROUPS.map(([key, title]) => {
          const isMine = (cup) => cup.players.some((player) => player.id === me.id) || cup.host.id === me.id;
          const group = all.filter((cup) => fits(cup) && (key === 'mine' ? cup.status !== 'completed' && isMine(cup) : cup.status === key && (key === 'completed' || !isMine(cup))));
          return group.length > 0 && <section key={key}><h2>{title}</h2><div className="cards">{group.map((cup) => {
            const mine = isMine(cup);
            const { status } = cup;
            const prize = cup.prize + cup.fee * cup.players.length;
            return (
              <article key={cup.id} className="match-card">
                <div className="board"><Surface game={cup.game} /><Prize amount={prize} /></div>
                <div className="match-info">
                  <h3><Link to={`/tournaments/${cup.id}`}>{cup.title}</Link></h3>
                  <p>{gameName(cup.game)}. {when(cup.startsAt)}</p>
                  <p className="match-note">{cup.winner ? `${cup.winner.name} won` : `${status === 'live' ? 'Being played. ' : ''}${cup.players.length} of ${cup.size} players`}</p>
                  <div className="seats"><Trophy /><span role="img" aria-label={`${cup.players.length} of ${cup.size} places taken`}>{Array.from({ length: cup.size }, (_, i) => <i key={i} className={i < cup.players.length ? 'taken' : ''} />)}</span></div>
                  {status === 'upcoming' && !mine && <p className="price">{cup.fee ? <><span className="coin" aria-hidden="true" />{coins(cup.fee)} to play</> : 'Free'}</p>}
                  <span className="button button-main" aria-hidden="true">{status === 'upcoming' && !mine ? 'Join' : 'See the cup'}</span>
                </div>
              </article>
            );
          })}</div></section>;
        })}</>}</Load>
    </>
  );
}
