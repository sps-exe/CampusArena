import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useData } from '../lib/useData';
import { GAMES, gameName } from '../lib/games';
import Load from '../components/Load';

export default function Leaderboard() {
  const me = useSession((s) => s.me);
  const [game, setGame] = useState('');
  const [days, setDays] = useState('');
  const [mine, setMine] = useState(false);
  const board = useData('leaderboard', { only_game: game || null, days: days ? Number(days) : null, my_college: mine }, 30_000);

  return (
    <>
      <div className="page-head"><h1>Leaderboard</h1></div>
      <div className="filters">
        <select value={game} onChange={(e) => setGame(e.target.value)} aria-label="Game"><option value="">Every game</option>{GAMES.map((name) => <option key={name} value={name}>{gameName(name)}</option>)}</select>
        <select value={days} onChange={(e) => setDays(e.target.value)} aria-label="Period"><option value="">All time</option><option value="30">Last 30 days</option><option value="7">Last 7 days</option></select>
        <label className="check"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Only my college</label>
      </div>
      <Load from={board}>{(players) => players.length === 0
        ? <div className="empty"><p>No finished matches here yet.</p><Link className="button" to="/matches">Find a match</Link></div>
        : <table className="standings">
          <thead><tr><th scope="col">Place</th><th scope="col">Player</th><th scope="col">Won</th><th scope="col">Played</th><th scope="col">Win rate</th></tr></thead>
          <tbody>{players.map((player) => {
            const placed = players.findIndex((other) => other.won === player.won && other.played === player.played) + 1;
            return <tr key={player.id} className={player.id === me.id ? 'me' : ''}>
              <td>{placed}</td><th scope="row"><Link to={`/players/${player.id}`}>{player.name}{player.id === me.id && ' (you)'}</Link><span>{player.college}</span></th>
              <td>{player.won}</td><td>{player.played}</td><td>{Math.round(player.won / player.played * 100)}%</td>
            </tr>;
          })}</tbody>
        </table>}</Load>
    </>
  );
}
