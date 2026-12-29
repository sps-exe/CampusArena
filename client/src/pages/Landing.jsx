import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../lib/api';
import { usePractice } from '../lib/usePractice';
import { STORIES } from '../demo/stories';
import Board from '../components/Board';
import Brand from '../components/Brand';
import CarromArena from '../components/CarromArena';
import CupShow from '../components/CupShow';
import HowItWorks from '../components/HowItWorks';
import Stands from '../components/Stands';
import { GAMES, gameName } from '../lib/games';

const RIYA = { id: 'riya', name: 'Riya Menon', team: 1 };
const YOU = { id: 'you', name: 'You', team: 2 };
const SHOWN = GAMES.filter((game) => game !== 'Custom' && game !== 'Carrom'); // carrom is played right above

export default function Landing() {
  const status = useSession((s) => s.status);
  const [game, setGame] = useState(SHOWN[1]);
  const [joined, setJoined] = useState(false);
  const { practise, opening, error } = usePractice();
  const tryIt = <button type="button" className="button button-main button-big" onClick={practise} disabled={opening} aria-busy={opening}>{opening ? 'Getting ready…' : 'Try it now'}</button>;

  return (
    <div className="landing">
      <header className="top"><div className="wrap"><Brand />
        <div className="top-end">{status === 'player' ? <Link className="button button-small" to="/matches">Go to my games</Link> : <Link className="button button-small" to="/login">Log in</Link>}</div>
      </div></header>
      <main>
        <section className="hero court court-play"><div className="wrap">
          <div className="hero-words">
            <h1>Play a game with someone on campus</h1>
            <p className="lead">Pick a game. Meet a player. Win coins.</p>
            <div className="hero-buttons">{tryIt}<Link className="button button-big button-line" to="/signup">Make an account</Link></div>
            {error && <p className="error" role="alert">{error}</p>}
            <p>You can try it without an account. Coins are only for fun, never real money.</p>
            <p className="fair"><Link to="/how">Is it fair? See what happens to the coins</Link></p>
          </div>
          <CarromArena />
        </div></section>
        <section className="court court-cups block"><div className="wrap games-block">
          <div><h2>Someone is waiting to play</h2><p className="lead">Tap a game. The field changes, the rules stay the same.</p>
            <div className="chips" role="group" aria-label="Choose a game">{SHOWN.map((name) => <button key={name} type="button" aria-pressed={name === game} onClick={() => { setGame(name); setJoined(false); }}>{gameName(name)}</button>)}</div>
            <p className="speech" aria-live="polite">{joined ? 'You are in! The winner gets 100 coins.' : `Riya wants to play ${gameName(game)}. Tap Join!`}</p></div>
          <Stands cheer={joined}><div className="flip" key={game}><Board large game={game} size={2} teamSize={1} stake={50} meId="you" players={joined ? [RIYA, YOU] : [RIYA]} onJoin={() => setJoined(true)} /></div></Stands>
        </div></section>
        <section className="court court-winners block"><div className="wrap"><h2>It is this easy</h2><HowItWorks /></div></section>
        <section className="court court-night block"><div className="wrap cup-block"><div><h2>Or play for a cup</h2><p className="lead">4, 8 or 16 players. Win every game and all the coins are yours.</p></div><CupShow /></div></section>
        <section className="court court-coins block"><div className="wrap what-if"><h2>What if something goes wrong?</h2><p className="lead">Choose one and see what happens to the coins, step by step.</p>
          <ul className="options">{STORIES.slice(1).map((story) => <li key={story.id}><Link className="option" to={`/how?story=${story.id}`}><strong>{story.title}</strong></Link></li>)}</ul></div></section>
        <section className="court court-play block last-call"><div className="wrap"><h2>Riya is ready. Are you?</h2>{tryIt}</div></section>
      </main>
      <footer><div className="wrap"><p>Made by Shaurya Pratap Singh. The first version was a team project with Aujasya Rajput, Aryan Singh Damara and kshlgrg.</p><a href="https://github.com/sps-exe/CampusArena">Source code</a></div></footer>
    </div>
  );
}
