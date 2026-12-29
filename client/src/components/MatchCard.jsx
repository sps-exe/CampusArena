import { Link } from 'react-router-dom';
import Board from './Board';
import { gameName } from '../lib/games';
import { coins, firstName, hasStarted, when } from '../lib/format';

/** One game in a list. The whole card opens it. */
export default function MatchCard({ match, meId, title, action = 'See the game', note }) {
  const heading = title ?? (match.game === 'Custom' ? match.title : `${firstName(match.host)} wants to play ${gameName(match.game)}`);
  return (
    <article className="match-card">
      <Board {...match} meId={meId} />
      <div className="match-info">
        <h3><Link to={`/matches/${match.id}`}>{heading}</Link></h3>
        {note ? <p className="match-note">{note}</p> : <>
          <p className="two-lines">{match.status === 'open' && hasStarted(match) ? 'Time has passed: ' : ''}{when(match.startsAt)}{match.rules && `. ${match.rules}`}</p>
          <p className="price">{match.stake ? <><span className="coin" aria-hidden="true" />{coins(match.stake)} to play</> : 'Free, just for fun'}</p>
        </>}
        <span className="button button-main" aria-hidden="true">{action}</span>
      </div>
    </article>
  );
}
