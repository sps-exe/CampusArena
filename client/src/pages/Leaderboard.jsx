import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useData } from '../lib/useData';
import { GAMES, gameName } from '../lib/games';
import { firstName, winRate } from '../lib/format';
import Face from '../components/Face';
import Load from '../components/Load';
import Trophy from '../components/Trophy';

const wins = (n) => `${n} ${n === 1 ? 'win' : 'wins'}`;
const cupsWon = (n) => `${n} ${n === 1 ? 'cup' : 'cups'}`;
const rate = ({ won, played }) => (played ? `${winRate(won, played)} of ${played}` : 'Cup games only');

export default function Leaderboard() {
  const me = useSession((s) => s.me);
  const [game, setGame] = useState('');
  const [days, setDays] = useState('');
  const [mine, setMine] = useState(false);
  const board = useData('leaderboard', { only_game: game || null, days: days ? Number(days) : null, my_college: mine }, 30_000);

  return (
    <>
      <div className="page-head"><div><h1>Winners</h1><p className="lead">Who wins the most games?</p></div></div>
      <div className="filters">
        <select value={game} onChange={(e) => setGame(e.target.value)} aria-label="Game"><option value="">All games</option>{GAMES.map((name) => <option key={name} value={name}>{gameName(name)}</option>)}</select>
        <select value={days} onChange={(e) => setDays(e.target.value)} aria-label="Time"><option value="">Since the beginning</option><option value="30">Last 30 days</option><option value="7">Last 7 days</option></select>
        <label className="check"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Only my college</label>
      </div>
      <Load from={board}>{(all) => {
        const players = all.filter((player) => player.won > 0 || player.cups > 0);
        if (!players.length) return <div className="empty"><p>No winners here yet. It could be you!</p><Link className="button button-main" to="/matches">Play a game</Link></div>;
        return <>
          <div className="stage">
            <div className="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${2 + i * 4.1}%`, animationDelay: `${(i * 7 % 11) / 10}s` }} />)}</div>
            <ol className="podium">{players.slice(0, 3).map((player, i) => <li key={player.id} className={`place-${i + 1}`}><Link to={`/players/${player.id}`}>{i === 0 && <Trophy />}<Face player={player} /><strong>{player.id === me.id ? 'You' : firstName(player)}</strong><span>{wins(player.won)}</span>{player.cups > 0 && <span className="cup-count">{cupsWon(player.cups)}</span>}<span>{rate(player)}</span></Link><b>{i + 1}</b></li>)}</ol>
          </div>
          {players.length > 3 && <ol className="ranking" start={4}>{players.slice(3).map((player, i) => <li key={player.id} className={player.id === me.id ? 'mine' : ''}><b>{i + 4}</b><Face player={player} /><p><Link to={`/players/${player.id}`}>{player.id === me.id ? 'You' : player.name}</Link><span>{player.college}</span></p><strong>{wins(player.won)}{player.cups > 0 && `, ${cupsWon(player.cups)}`}<span>{rate(player)}</span></strong></li>)}</ol>}
        </>;
      }}</Load>
    </>
  );
}
