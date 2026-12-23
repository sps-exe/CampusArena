import { Link } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useData } from '../lib/useData';
import { gameName } from '../lib/games';
import { coins, when } from '../lib/format';
import Load from '../components/Load';
import Surface from '../components/Surface';

const GROUPS = [['upcoming', 'You can join these'], ['live', 'Being played now'], ['completed', 'Finished']];

export default function Tournaments() {
  const me = useSession((s) => s.me);
  const cups = useData('list_tournaments');
  return (
    <>
      <div className="page-head"><div><h1>Cups</h1><p className="lead">Many players. Win every game and you win the cup!</p></div><Link className="button button-main" to="/tournaments/new">Start a cup</Link></div>
      <Load from={cups}>{(all) => all.length === 0
        ? <div className="empty"><p>There are no cups yet. Start the first one!</p></div>
        : GROUPS.map(([status, title]) => {
          const group = all.filter((cup) => cup.status === status);
          return group.length > 0 && <section key={status}><h2>{title}</h2><div className="cards">{group.map((cup) => {
            const mine = cup.players.some((player) => player.id === me.id) || cup.host.id === me.id;
            const prize = cup.prize + cup.fee * cup.players.length;
            return (
              <article key={cup.id} className="match-card">
                <div className="board"><Surface game={cup.game} />{prize > 0 && <div className="prize"><strong>{prize.toLocaleString()}</strong><span>to win</span></div>}</div>
                <div className="match-info">
                  <h3><Link to={`/tournaments/${cup.id}`}>{cup.title}</Link></h3>
                  <p>{gameName(cup.game)}. {when(cup.startsAt)}</p>
                  <p className="match-note">{cup.winner ? `${cup.winner.name} won` : `${cup.players.length} of ${cup.size} players`}</p>
                  {status === 'upcoming' && !mine && <p className="price">{cup.fee ? <><span className="coin" aria-hidden="true" />{coins(cup.fee)} to play</> : 'Free'}</p>}
                  <span className="button button-main" aria-hidden="true">{status === 'upcoming' && !mine ? 'Join' : 'See the cup'}</span>
                </div>
              </article>
            );
          })}</div></section>;
        })}</Load>
    </>
  );
}
