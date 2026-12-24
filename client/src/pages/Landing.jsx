import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../lib/api';
import { usePractice } from '../lib/usePractice';
import { STORIES } from '../demo/stories';
import Board from '../components/Board';
import Brand from '../components/Brand';
import HowItWorks from '../components/HowItWorks';
import { gameName } from '../lib/games';

const RIYA = { id: 'riya', name: 'Riya Menon', team: 1 };
const YOU = { id: 'you', name: 'You', team: 2 };
const SHOWN = ['Table Tennis', 'Chess', 'Carrom', 'FIFA / EA FC', 'Mario Kart', 'Valorant'];

export default function Landing() {
  const status = useSession((s) => s.status);
  const [game, setGame] = useState(SHOWN[0]);
  const [joined, setJoined] = useState(false);
  const { practise, opening, error } = usePractice();

  return (
    <div className="landing">
      <header className="top"><div className="wrap"><Brand />
        <div className="top-end">{status === 'player' ? <Link className="button button-small" to="/matches">Go to my games</Link> : <Link className="button button-small" to="/login">Log in</Link>}</div>
      </div></header>
      <main>
        <section className="hero wrap">
          <div>
            <h1>Play a game with someone on campus</h1>
            <p className="lead">Pick a game. Meet a player. Win coins.</p>
            <div className="hero-buttons">
              <button type="button" className="button button-main button-big" onClick={practise} disabled={opening}>{opening ? 'Getting ready…' : 'Try it now'}</button>
              <Link className="button button-big" to="/signup">Make an account</Link>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <p className="quiet">You can try it without an account. Coins are only for fun, never real money.</p>
            <p><Link to="/how">Is it fair? See what happens to the coins</Link></p>
          </div>
          <div>
            <Board large game={game} size={2} teamSize={1} stake={50} meId="you" players={joined ? [RIYA, YOU] : [RIYA]} onJoin={() => setJoined(true)} />
            <p className="speech" aria-live="polite">{joined ? 'Yay, you are in! The winner gets 100 coins.' : `Riya wants to play ${gameName(game)}. Tap Join!`}</p>
            <div className="chips" role="group" aria-label="Choose a game">{SHOWN.map((name) => <button key={name} type="button" aria-pressed={name === game} onClick={() => { setGame(name); setJoined(false); }}>{gameName(name)}</button>)}</div>
          </div>
        </section>
        <section className="band"><div className="wrap"><h2>It is this easy</h2><HowItWorks />
          <div className="row row-center"><button type="button" className="button button-main button-big" onClick={practise} disabled={opening}>{opening ? 'Getting ready…' : 'Try it now'}</button></div></div></section>
        <section className="wrap what-if"><h2>What if something goes wrong?</h2><p className="lead">Choose one and see what happens to the coins, step by step.</p>
          <ul className="options">{STORIES.slice(1).map((story) => <li key={story.id}><Link className="option" to={`/how?story=${story.id}`}><strong>{story.title}</strong></Link></li>)}</ul></section>
      </main>
      <footer className="wrap"><p>Made by Shaurya Pratap Singh. The first version was a team project with Aujasya Rajput, Aryan Singh Damara and kshlgrg.</p><a href="https://github.com/sps-exe/CampusArena">Source code</a></footer>
    </div>
  );
}
