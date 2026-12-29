import { Link } from 'react-router-dom';
import { useData } from '../lib/useData';
import { gameName } from '../lib/games';
import { firstName, when } from '../lib/format';
import Face from './Face';

const names = (players) => (players?.length > 2 ? `${firstName(players[0])} and ${players.length - 1} others` : (players ?? []).map(firstName).join(' and '));

function words({ kind, winners, losers, game, title }) {
  if (kind === 'joined') return <><b>{names(winners)}</b> joined {title}</>;
  if (kind === 'cup') return <><b>{names(winners)}</b> won the cup {title}</>;
  return <><b>{names(winners)}</b> beat {names(losers)}{game === 'Custom' ? ` at ${title}` : ` at ${gameName(game)}`}</>;
}

/** Who has CampusArena open right now, and the last things that happened. An extra: without an answer it stays away. */
export default function CampusNow() {
  const { data } = useData('campus_now', {}, 15_000);
  if (!data || (!data.online.length && !data.happened.length)) return null;
  return (
    <section className="now">
      <h2>On campus now</h2>
      {data.online.length > 0 && <ul className="online" aria-label="Players who are here">{data.online.slice(0, 12).map((player) => <li key={player.id}><Link to={`/players/${player.id}`}><Face player={player} /><span>{firstName(player)}</span></Link></li>)}</ul>}
      <ul className="happened-now">{data.happened.map((item) => <li key={item.at + item.path + item.kind}><Link to={item.path}><Face player={item.winners[0]} /><span>{words(item)}</span></Link><time>{when(item.at)}</time></li>)}</ul>
    </section>
  );
}
