import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GOAL, chooseShot, endTurn, newGame, shoot } from '../arena/carrom';
import { createView } from '../arena/view';
import { calm, flyCoins } from '../lib/motion';
import Count from './Count';
import Face from './Face';

const RIYA = { name: 'Riya Menon' };
const YOU = { name: 'You' };
const PRICE = 50;
const PULL = 26; // a pull this long, in hundredths of the board, is a full-power shot

const TALK = {
  ready: 'Riya put in 50 coins. Put in yours to play her!',
  you: 'Your turn. Pull the striker back and let go!',
  again: 'In! You play again.',
  rolling: 'Go, go, go!',
  riya: 'Riya’s turn…',
  foul: 'Oops, your striker fell in. Riya’s turn…'
};

function Seat({ side, player, purse, score, innerRef }) {
  return (
    <div className={`gate gate-${side}`} ref={innerRef}>
      <span className="gate-face"><Face player={player} /></span>
      <p><strong>{player.name.split(' ')[0]}</strong><span className="gate-purse"><span className="coin" aria-hidden="true" /><Count value={purse} delay={450} /></span></p>
      <span className="pips" role="img" aria-label={`${score} of ${GOAL} coins in a corner`}>{Array.from({ length: GOAL }, (_, i) => <i key={i} className={i < score ? 'full' : ''} />)}</span>
    </div>
  );
}

/** A real game of carrom against Riya: put in coins, play, say who won. The whole idea of the app in one minute. */
export default function CarromArena() {
  const [stage, setStage] = useState('ready');
  const [score, setScore] = useState([0, 0]);
  const [purses, setPurses] = useState({ you: 500, riya: 450, held: 50 });
  const [spot, setSpot] = useState(null); // where the striker waits for your finger
  const [said, setSaid] = useState(null); // your answer to "Who won?"
  const canvas = useRef(null);
  const board = useRef(null);
  const [you, riya, pot, question] = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const arena = useRef(null); // the game and its picture
  const aim = useRef({ angle: -Math.PI / 2, power: 0.6 });
  const pulling = useRef(false);
  const played = useRef(false);

  useEffect(() => {
    const timers = new Set();
    const wait = (job, time) => { const id = setTimeout(() => { timers.delete(id); job(); }, time); timers.add(id); };
    const me = { game: newGame() };

    const yourTurn = (words) => { aim.current = { angle: -Math.PI / 2, power: 0.6 }; setStage(words); setSpot({ x: me.game.striker.x, y: me.game.striker.y }); };
    const riyaPlays = (words = 'riya') => {
      setStage(words);
      wait(() => {
        const shot = chooseShot(me.game, 1);
        me.view.aimAt(shot);
        wait(() => { shoot(me.game, shot.angle, shot.power); me.view.roll(); }, 650);
      }, words === 'foul' ? 1300 : 700);
    };
    me.view = createView(canvas.current, {
      still: calm(),
      onPocket: (now) => setScore((old) => (me.game.turn ? [old[0], now] : [now, old[1]])),
      onRest: (before) => {
        const who = me.game.turn;
        const { foul, pocketed } = endTurn(me.game, before);
        setScore([...me.game.score]);
        me.view.show(me.game);
        if (me.game.winner !== null) { me.view.cheer(me.game.winner, 2.4); wait(() => setStage('ask'), 700); }
        else if (me.game.turn === 0) yourTurn(who === 0 && pocketed ? 'again' : 'you');
        else riyaPlays(who === 0 && foul ? 'foul' : 'riya');
      }
    });
    me.view.show(me.game);
    me.begin = () => yourTurn('you');
    me.restart = () => { me.game = newGame(); me.view.show(me.game); };
    arena.current = me;
    return () => { timers.forEach(clearTimeout); me.view.close(); };
  }, []);

  // The pressed button is gone now, so whoever plays with the keyboard goes on with what took its place.
  useEffect(() => {
    if (stage === 'ask' || stage === 'end') question.current?.focus({ preventScroll: true });
    else if (played.current && document.activeElement === document.body) board.current.querySelector('button')?.focus({ preventScroll: true });
  }, [stage, spot, said, question]);

  const join = () => {
    played.current = true;
    flyCoins(you.current.querySelector('.coin'), pot.current);
    setPurses({ you: 450, riya: 450, held: 100 });
    arena.current.view.cheer('all', 2.2);
    arena.current.begin();
  };

  const fire = () => {
    const { game, view } = arena.current;
    setSpot(null);
    setStage('rolling');
    shoot(game, aim.current.angle, aim.current.power);
    view.roll();
  };
  const pull = (event) => {
    if (!pulling.current) return;
    const box = board.current.getBoundingClientRect();
    const dx = ((event.clientX - box.left) / box.width) * 100 - spot.x;
    const dy = ((event.clientY - box.top) / box.height) * 100 - spot.y;
    const far = Math.hypot(dx, dy);
    pulling.current = { far };
    if (far > 2) aim.current = { angle: Math.atan2(-dy, -dx), power: Math.min(1, 0.2 + (far / PULL) * 0.8) };
    arena.current.view.aimAt(far > 4 ? aim.current : null);
  };
  const letGo = () => {
    const { far = 0 } = pulling.current || {};
    pulling.current = false;
    if (far > 4) fire(); else arena.current.view.aimAt(null);
  };
  const keys = (event) => {
    const now = aim.current;
    const next = { ArrowLeft: { angle: now.angle - 0.05 }, ArrowRight: { angle: now.angle + 0.05 }, ArrowUp: { power: Math.min(1, now.power + 0.08) }, ArrowDown: { power: Math.max(0.2, now.power - 0.08) } }[event.key];
    if (!next) return;
    event.preventDefault();
    aim.current = { ...now, ...next };
    arena.current.view.aimAt(aim.current);
  };

  const youWon = score[0] >= GOAL;
  const answer = (pick) => {
    setSaid(pick);
    setStage('end');
    const honest = (pick === 'you') === youWon;
    if (!honest) return;
    flyCoins(pot.current, (youWon ? you : riya).current.querySelector('.coin'), 10);
    setPurses((old) => ({ ...old, held: 0, [youWon ? 'you' : 'riya']: old[youWon ? 'you' : 'riya'] + 100 }));
    arena.current.view.cheer('all', 4);
  };
  const again = () => {
    arena.current.restart();
    setScore([0, 0]);
    setSaid(null);
    setPurses({ you: 500, riya: 450, held: 50 });
    setStage('ready');
  };
  const agreed = said && (said === 'you') === youWon;

  return (
    <div className="arena" role="group" aria-label="A game of carrom against Riya">
      <canvas ref={canvas} aria-hidden="true" />
      <Seat side="riya" player={RIYA} purse={purses.riya} score={score[1]} innerRef={riya} />
      <Seat side="you" player={YOU} purse={purses.you} score={score[0]} innerRef={you} />
      <div className="gate gate-pot"><div className="prize" ref={pot}><strong><Count value={purses.held} delay={500} /></strong><span>held</span></div></div>
      <div className="arena-board" ref={board}>
        {stage === 'ready' && <button type="button" className="join-disc" onClick={join}><strong>Play</strong><span>for {PRICE} coins</span></button>}
        {spot && <button type="button" className="pull" style={{ left: `${spot.x}%`, top: `${spot.y}%` }} aria-label="Striker. Left and right arrows aim, up and down change the power, Enter shoots"
          onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); pulling.current = { far: 0 }; }} onPointerMove={pull} onPointerUp={letGo} onPointerCancel={() => { pulling.current = false; arena.current.view.aimAt(null); }}
          onKeyDown={keys} onFocus={(event) => event.target.matches(':focus-visible') && arena.current.view.aimAt(aim.current)} onClick={(event) => event.detail === 0 && fire()}><span className="pull-hint" aria-hidden="true" /></button>}
        {(stage === 'ask' || stage === 'end') && (
          <div className="arena-card" ref={question} tabIndex={-1} aria-live="polite">
            {stage === 'ask' ? <>
              <h2>{youWon ? 'You got three first!' : 'Riya got three first.'} Who won?</h2>
              <p>The app does not watch the game. It asks both of you.</p>
              <div className="answers"><button type="button" className="button button-main" onClick={() => answer('you')}>I won</button><button type="button" className="button" onClick={() => answer('riya')}>Riya won</button></div>
            </> : agreed ? <>
              <h2>{youWon ? '100 coins for you!' : '100 coins for Riya'}</h2>
              <p>Riya said the same as you, so the coins went to the winner.</p>
              <button type="button" className="button button-main" onClick={again}>Play again</button>
            </> : <>
              <h2>Riya says: “{youWon ? 'You' : 'I'} won.”</h2>
              <p>You two do not agree, so nobody gets the coins. <Link to="/how?story=both">What happens then?</Link></p>
              <button type="button" className="button button-main" onClick={() => setStage('ask')}>Change my answer</button>
            </>}
          </div>
        )}
      </div>
      <p className="arena-talk" role="status">{TALK[stage] ?? (stage === 'ask' ? 'Now the app asks you both.' : agreed ? 'That is how every game here works.' : 'Only the same answer counts.')}</p>
    </div>
  );
}
