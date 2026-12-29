import Face from './Face';
import Prize from './Prize';
import Surface from './Surface';
import { shortName } from '../lib/format';

// Without teams: rows above and below the prize, never on top of it.
const RING = {
  3: [[18, 50], [82, 27], [82, 73]],
  4: [[18, 27], [82, 27], [18, 73], [82, 73]],
  5: [[15, 30], [50, 16], [85, 30], [27, 80], [73, 80]],
  6: [[14, 25], [50, 17], [86, 25], [14, 75], [50, 83], [86, 75]],
  7: [[12, 25], [37, 17], [63, 17], [88, 25], [12, 75], [50, 83], [88, 75]],
  8: [[12, 25], [37, 17], [63, 17], [88, 25], [12, 75], [37, 83], [63, 83], [88, 75]]
};

const COLOURS = ['#ff7a26', '#2f63f0', '#ffc21f', '#e5322b', '#19b3a6', '#ffffff', '#7a3b1d', '#9bd84a'];

/** Where a player stands, in percent. Two sides face each other; without teams everyone stands around the prize. */
function place(sides, teamSize, team, index) {
  if (sides > 2) {
    return RING[sides][team - 1];
  }
  const fromEdge = teamSize < 4 ? 21 : index % 2 ? 33 : 13;
  const y = teamSize === 1 ? 50 : (teamSize === 2 ? index : Math.floor(index / 2)) ? 72 : 27;
  return [team === 1 ? fromEdge : 100 - fromEdge, y];
}

/** The playing surface with everyone on it and the prize in the middle. */
export default function Board({ game, size, teamSize, players, stake, meId, winningTeam, onJoin, busy, large, prizeLabel }) {
  const sides = size / teamSize;
  const spots = [];
  for (let team = 1; team <= sides; team++) {
    const members = players.filter((player) => player.team === team);
    for (let i = 0; i < teamSize; i++) {
      const [left, top] = place(sides, teamSize, team, i);
      spots.push({ team, player: members[i], next: i === members.length, style: { left: `${left}%`, top: `${top}%`, '--team': COLOURS[team - 1] } });
    }
  }

  return (
    <div className={`board${large ? ' board-large' : ''}${size > 2 ? ' board-crowded' : ''}${size > 4 ? ' board-full' : ''}`}>
      <Surface game={game} />
      <Prize amount={stake * size} label={prizeLabel} gone={winningTeam > 0} />
      {spots.map(({ team, player, next, style }, i) => {
        if (player) {
          const won = winningTeam && player.team === winningTeam;
          return (
            <div key={i} className={`spot${player.id === meId ? ' me' : ''}${won ? ' won' : winningTeam ? ' lost' : ''}`} style={style}>
              <span className="disc"><Face player={player} mood={winningTeam && !won ? 'sad' : 'happy'} /></span>
              <span className="spot-name">{player.id === meId ? 'You' : shortName(player, players)}</span>
            </div>
          );
        }
        if (onJoin && next) {
          return (
            <button key={i} type="button" className="spot spot-open" style={style} disabled={busy} onClick={() => onJoin(team)} aria-label={teamSize > 1 ? `Join team ${team}` : 'Join this game'}>
              <span className="disc">Join</span>
            </button>
          );
        }
        return <div key={i} className="spot spot-empty" style={style}><span className="disc">?</span></div>;
      })}
    </div>
  );
}
