import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { startDemo, useSession } from '../lib/api';
import Board from '../components/Board';
import Brand from '../components/Brand';
import { GAMES, gameName } from '../lib/games';

const RIYA = { id: 'riya', name: 'Riya Menon', team: 1 };
const YOU = { id: 'you', name: 'You', team: 2 };
const duel = { size: 2, teamSize: 1, stake: 50, meId: 'you' };

export default function Landing() {
  const navigate = useNavigate();
  const status = useSession((s) => s.status);
  const [game, setGame] = useState('Table Tennis');
  const [joined, setJoined] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');

  const openDemo = async () => {
    setOpening(true);
    setError('');
    try {
      if (status !== 'demo') await startDemo();
      navigate('/matches');
    } catch {
      setError('The demo could not be loaded. Check your connection and try again.');
      setOpening(false);
    }
  };

  const demoButton = <button type="button" className="button button-main" onClick={openDemo} disabled={opening}>{opening ? 'Setting up the demo…' : 'Try the demo'}</button>;

  return (
    <div className="landing">
      <header className="top"><div className="wrap">
        <Brand />
        <div className="top-end">{status === 'player' || status === 'demo'
          ? <Link className="button" to="/matches">Open your matches</Link>
          : <><Link className="text-link" to="/login">Log in</Link><Link className="button" to="/signup">Sign up</Link></>}</div>
      </div></header>

      <main>
        <section className="hero wrap">
          <div className="hero-text">
            <h1>Someone on campus wants a game</h1>
            <p>Host a match in any of eight games, or take the empty side of someone else’s. Both players put in campus credits, and the winner takes the pot.</p>
            <div className="row">{demoButton}<Link className="button" to="/signup">Sign up with a college email</Link></div>
            {error && <p className="error" role="alert">{error}</p>}
            <p className="quiet">The demo needs no account and downloads about 6 MB. Credits are only points and never real money.</p>
          </div>
          <div className="hero-board">
            <Board {...duel} large game={game} players={joined ? [RIYA, YOU] : [RIYA]} onJoin={() => setJoined(true)} />
            <p className="hero-caption" aria-live="polite">{joined ? 'You are in. The pot is ready.' : 'Riya is waiting. Take the other side.'}</p>
            <div className="game-picker" role="group" aria-label="Choose a game">
              {GAMES.map((name) => <button key={name} type="button" aria-pressed={name === game} onClick={() => { setGame(name); setJoined(false); }}>{gameName(name)}</button>)}
            </div>
          </div>
        </section>

        <section className="steps"><div className="wrap">
          <h2>How a match works</h2>
          <ol>
            <li><Board {...duel} game="Carrom" players={[RIYA]} />
              <h3>Host or join</h3><p>Choose the game, the time and the stake. Everyone puts the same number of credits into the pot.</p></li>
            <li><Board {...duel} game="Carrom" players={[RIYA, YOU]} />
              <h3>Meet and play</h3><p>The match gets its own chat, so you can agree on a table, a room code or a time.</p></li>
            <li><Board {...duel} game="Carrom" players={[RIYA, YOU]} winningTeam={2} />
              <h3>Agree on the result</h3><p>Both sides say who won. The pot is paid when the answers match. If someone stays silent for two days, the other answer counts.</p></li>
          </ol>
        </div></section>

        <section className="more wrap">
          <div><h2>Knockout tournaments</h2><p>Open one for 4, 8 or 16 players. The bracket is drawn at random, winners move on by themselves, and the champion is paid the prize.</p></div>
          <div><h2>A leaderboard you can filter</h2><p>See who wins most in each game, this week or all time, across every college or only yours.</p></div>
          <div><h2>Never out for good</h2><p>You start with 500 credits. If you drop below 100, you can top up by 100 once a day.</p></div>
        </section>
      </main>
      <footer className="wrap"><p>CampusArena is a student project by Shaurya Pratap Singh, Aujasya Rajput, Aryan Singh Damara and kshlgrg.</p><a href="https://github.com/sps-exe/CampusArena">Source code</a></footer>
    </div>
  );
}
