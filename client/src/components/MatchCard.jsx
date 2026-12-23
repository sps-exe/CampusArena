import { Link } from 'react-router-dom';
import Board from './Board';
import { formatName, gameName } from '../lib/games';
import { when } from '../lib/format';

export default function MatchCard({ match, meId, onJoin, busy, note }) {
  const playing = match.players.some((player) => player.id === meId);
  return (
    <article className="match-card">
      <Board {...match} meId={meId} busy={busy} onJoin={playing || match.status !== 'open' ? undefined : (side) => onJoin?.(match, side)} />
      <div className="match-info">
        <h3><Link to={`/matches/${match.id}`}>{match.title}</Link></h3>
        <p>{gameName(match.game)}, {formatName(match)}</p>
        <p>{when(match.startsAt)}</p>
        {note ? <p className="match-note">{note}</p> : <p className="quiet">{match.stake ? `${match.stake} credits to join` : 'Free to join'}, hosted at {match.host.college}</p>}
      </div>
    </article>
  );
}
