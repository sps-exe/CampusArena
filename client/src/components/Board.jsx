import Surface from './Surface';
import { initials, shortName } from '../lib/format';

/** Where a player stands, in percent. Two sides face each other; a free-for-all stands in a ring. */
function place(sides, teamSize, team, index) {
  if (sides > 2) {
    const turn = sides % 4 ? team - 1 : team - .5; // keeps the spot above the pot free
    const angle = (turn / sides) * 2 * Math.PI - Math.PI;
    return [50 + 37 * Math.cos(angle), 50 + 32 * Math.sin(angle)];
  }
  const fromEdge = teamSize < 4 ? 21 : index % 2 ? 33 : 13;
  const y = teamSize === 1 ? 50 : (teamSize === 2 ? index : Math.floor(index / 2)) ? 72 : 27;
  return [team === 1 ? fromEdge : 100 - fromEdge, y];
}

/** The playing surface with everyone on it and the pot in the middle. */
export default function Board({ game, size, teamSize, players, stake, meId, winningTeam, onJoin, busy, large }) {
  const sides = size / teamSize;
  const spots = [];
  for (let team = 1; team <= sides; team++) {
    const members = players.filter((player) => player.team === team);
    for (let i = 0; i < teamSize; i++) {
      const [left, top] = place(sides, teamSize, team, i);
      spots.push({ team, player: members[i], next: i === members.length, style: { left: `${left}%`, top: `${top}%` } });
    }
  }

  return (
    <div className={`board${large ? ' board-large' : ''}${size > 2 ? ' board-crowded' : ''}${size > 5 ? ' board-full' : ''}`}>
      <Surface game={game} />
      {stake > 0 && <div className={`pot${stake * size > 999 ? ' pot-long' : ''}`}><strong>{(stake * size).toLocaleString()}</strong><span>in the pot</span></div>}
      {spots.map(({ team, player, next, style }, i) => {
        if (player) {
          const state = winningTeam && (player.team === winningTeam ? ' won' : ' lost');
          return (
            <div key={i} className={`spot${player.id === meId ? ' me' : ''}${state || ''}`} style={style}>
              <span className="disc" aria-hidden="true">{initials(player.name)}</span>
              <span className="spot-name">{player.id === meId ? 'You' : shortName(player, players)}</span>
            </div>
          );
        }
        if (onJoin && next) {
          return (
            <button key={i} type="button" className="spot spot-open" style={style} disabled={busy} onClick={() => onJoin(team)}
              aria-label={teamSize > 1 ? `Join side ${team}` : 'Join this match'}>
              <span className="disc">Join</span>
            </button>
          );
        }
        return <div key={i} className="spot spot-empty" style={style}><span className="disc" /></div>;
      })}
    </div>
  );
}
