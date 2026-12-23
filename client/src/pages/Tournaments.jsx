import { Link } from 'react-router-dom';
import { useData } from '../lib/useData';
import { gameName } from '../lib/games';
import { credits, when } from '../lib/format';
import Load from '../components/Load';
import Surface from '../components/Surface';

const GROUPS = [['live', 'Being played'], ['upcoming', 'Sign-up is open'], ['completed', 'Finished']];

export default function Tournaments() {
  const cups = useData('list_tournaments');
  return (
    <>
      <div className="page-head"><h1>Tournaments</h1><Link className="button button-main" to="/tournaments/new">Host a tournament</Link></div>
      <Load from={cups}>{(all) => all.length === 0
        ? <div className="empty"><p>No tournaments yet. The first one could be yours.</p></div>
        : GROUPS.map(([status, title]) => {
          const group = all.filter((cup) => cup.status === status);
          return group.length > 0 && (
            <section key={status}><h2>{title}</h2><ul className="cup-list">{group.map((cup) => (
              <li key={cup.id}>
                <Surface game={cup.game} />
                <div><h3><Link to={`/tournaments/${cup.id}`}>{cup.title}</Link></h3><p>{gameName(cup.game)}, {when(cup.startsAt)}</p></div>
                <p>{cup.winner ? `Won by ${cup.winner.name}` : `${cup.players.length} of ${cup.size} players`}</p>
                <p className="cup-prize"><span className="coin" aria-hidden="true" />{credits(cup.prize + cup.fee * cup.players.length)} prize</p>
              </li>
            ))}</ul></section>
          );
        })}</Load>
    </>
  );
}
