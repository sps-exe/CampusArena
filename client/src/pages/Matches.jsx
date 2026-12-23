import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { GAMES, gameName } from '../lib/games';
import Load from '../components/Load';
import MatchCard from '../components/MatchCard';

export default function Matches() {
  const me = useSession((s) => s.me);
  const navigate = useNavigate();
  const matches = useData('list_matches');
  const join = useAction(matches.refresh);
  const [game, setGame] = useState('');
  const [search, setSearch] = useState('');
  const [nearby, setNearby] = useState(false);

  const joinMatch = async (match, side) => {
    if (await join.run('join_match', { match: match.id, side }, `You joined "${match.title}"`)) navigate(`/matches/${match.id}`);
  };

  return (
    <>
      <div className="page-head"><h1>Matches</h1><Link className="button button-main" to="/matches/new">Host a match</Link></div>
      {join.error && <p className="error" role="alert">{join.error}</p>}
      <Load from={matches}>{(all) => {
        const mine = all.filter((match) => match.players.some((player) => player.id === me.id));
        const words = search.trim().toLowerCase();
        const open = all.filter((match) => !mine.includes(match) && match.status === 'open' && (!game || match.game === game)
          && (!nearby || match.host.college.toLowerCase() === me.college.toLowerCase())
          && (!words || `${match.title} ${match.game} ${match.host.name}`.toLowerCase().includes(words)));
        return <>
          {mine.length > 0 && <section>
            <h2>Yours</h2>
            <div className="cards">{mine.map((match) => <MatchCard key={match.id} match={match} meId={me.id}
              note={match.status === 'open' ? `Waiting for ${match.size - match.players.length} more` : 'Ready to play. Enter the result when you are done.'} />)}</div>
          </section>}
          <section>
            <h2>Open to join</h2>
            <div className="filters">
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, game or host" aria-label="Search matches" />
              <select value={game} onChange={(e) => setGame(e.target.value)} aria-label="Game"><option value="">Every game</option>{GAMES.map((name) => <option key={name} value={name}>{gameName(name)}</option>)}</select>
              <label className="check"><input type="checkbox" checked={nearby} onChange={(e) => setNearby(e.target.checked)} /> Only my college</label>
            </div>
            {open.length ? <div className="cards">{open.map((match) => <MatchCard key={match.id} match={match} meId={me.id} busy={join.busy} onJoin={joinMatch} />)}</div>
              : <div className="empty"><p>{game || words || nearby ? 'No open match fits these filters.' : 'Nobody is waiting for a game right now.'}</p><Link className="button" to="/matches/new">Host one yourself</Link></div>}
          </section>
        </>;
      }}</Load>
    </>
  );
}
