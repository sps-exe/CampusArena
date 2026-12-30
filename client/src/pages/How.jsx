import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { loadRules, useSession } from '../lib/api';
import { coins } from '../lib/format';
import { calm } from '../lib/motion';
import { usePractice } from '../lib/usePractice';
import { plainError } from '../lib/words';
import { STORIES, createStage, damage } from '../demo/stories';
import Board from '../components/Board';
import Brand from '../components/Brand';
import Count from '../components/Count';
import Stands from '../components/Stands';

const RULES = 'https://github.com/sps-exe/CampusArena/tree/main/client/supabase/migrations';
const BEFORE = { you: 500, riya: 500, held: 0, match: null };
const total = (now) => now.you + now.riya + now.held;

function Purses({ now }) {
  return (
    <dl className="purses">
      <div><dt>You</dt><dd><Count value={now.you} /></dd></div>
      <div className={now.held ? 'holding' : ''}><dt>Held</dt><dd><Count value={now.held} /></dd></div>
      <div><dt>Riya</dt><dd><Count value={now.riya} /></dd></div>
      <div className={total(now) > total(BEFORE) ? 'wrong' : ''}><dt>Total</dt><dd><Count value={total(now)} /></dd></div>
    </dl>
  );
}

/** What one step really did, read from the balances before and after it. */
function Effect({ before, now, refused }) {
  const moved = [['You', before.you, now.you], ['Riya', before.riya, now.riya], ['Held', before.held, now.held]].filter(([, was, is]) => was !== is);
  return (
    <>
      {refused && <span className="refused">The app says: “{plainError(refused)}”</span>}
      <span className="moved">{moved.length ? moved.map(([name, was, is]) => <span key={name}>{name} {was} → <b>{is}</b></span>) : 'No coins move.'}</span>
    </>
  );
}

function Story({ story, stage, problem, onRetry }) {
  const [run, setRun] = useState(null);
  const [done, setDone] = useState([]);
  const [broken, setBroken] = useState(null); // the same steps without the rule
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pressedAt = useRef(0);
  const alive = useRef(true);
  const panel = useRef(null);
  const next = story.steps[done.length];
  const last = done.at(-1);
  const now = (broken ?? done).at(-1)?.now ?? BEFORE;
  const following = STORIES[(STORIES.indexOf(story) + 1) % STORIES.length];

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  useEffect(() => { if (document.activeElement === document.body) panel.current.focus({ preventScroll: true }); }, [broken, run]); // the pressed button may be gone

  // On one column the board stays on top, so bring what was just explained into view right under it.
  useEffect(() => {
    if ((done.length || broken) && matchMedia('(max-width: 900px)').matches) panel.current.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
  }, [done, broken]);

  // One press, one step: a double click must not skip a step.
  const press = (job) => async () => {
    if (busy || performance.now() - pressedAt.current < 350) return;
    setBusy(true);
    setError('');
    try {
      await job();
    } catch (failure) {
      console.error(failure);
      if (alive.current) { setRun(null); setDone([]); setBroken(null); setError('This stopped working. Press the button to start the story again.'); }
    }
    pressedAt.current = performance.now();
    if (alive.current) setBusy(false);
  };

  const step = press(async () => {
    const mine = run ?? await stage.begin();
    if (!mine) return;
    setRun(mine);
    const result = await mine.play(next);
    if (result) setDone((old) => [...old, result]);
  });
  const without = press(async () => {
    const mine = await stage.begin(story.cuts);
    const results = [];
    for (const each of story.steps) {
      const result = await mine?.play(each);
      if (!result) return;
      results.push(result);
    }
    setBroken(results);
  });
  const again = press(() => { setRun(null); setDone([]); setBroken(null); });

  const match = now.match;
  const earlier = broken ?? done.slice(0, next ? -1 : undefined);

  return (
    <div className="match-page explain">
      <div>
        <Stands cheer={match?.status === 'completed'}><Board large game="Carrom" size={2} teamSize={1} stake={now.held / 2} prizeLabel="held" players={match?.players ?? []} winningTeam={match?.winningTeam} meId={match?.players.find((player) => player.name === 'Sam Player')?.id} /></Stands>
        <Purses now={now} />
      </div>
      <section className="panel what-now" ref={panel} tabIndex={-1} aria-label={story.title}>
        <div aria-live="polite" className="latest">
          {broken ? <>
            <h2>Without this rule</h2>
            <p className="lead">Now {story.missing}. The same steps end like this:</p>
            <p className="error">{damage(now)}</p>
            <table className="compare"><thead><tr><th scope="col">In the end</th><th scope="col">You</th><th scope="col">Riya</th><th scope="col">Held</th></tr></thead><tbody>
              {[['With the rule', last.now], ['Without it', now]].map(([name, end]) => <tr key={name}><th scope="row">{name}</th><td>{end.you}</td><td>{end.riya}</td><td>{end.held}</td></tr>)}
            </tbody></table>
          </> : <>
            <h2>{last ? last.step.does : story.title}</h2>
            {last ? <><p className="effect"><Effect {...last} /></p>{last.step.why && <p className="lead">{last.step.why}</p>}</> : <p className="lead">You and Riya have {coins(BEFORE.you)} each. Press the button to see what happens, one step at a time.</p>}
            {!next && <p className="success"><strong>The rule: </strong>{story.rule}</p>}
          </>}
        </div>
        {(error || problem) && <p className="error" role="alert">{error || problem}</p>}
        {problem ? <button type="button" className="button button-main" onClick={onRetry}>Try again</button>
          : broken ? <div className="row"><Link className="button button-main" to={`/how?story=${following.id}`}>Next: {following.title}</Link><button type="button" className="button" onClick={again}>Start again</button></div>
          : <button type="button" className="button button-main" aria-disabled={busy || !stage} onClick={next ? step : without}>
            {!stage ? 'Getting the rules ready…' : next ? `${done.length ? 'Next' : 'Start'}: ${next.does}` : 'What if this rule was missing?'}</button>}
        {earlier.length > 0 && <><h3>{broken || !next ? 'All steps' : 'Before that'}</h3><ol className="happened">{earlier.map((item, i) => <li key={i}><b>{item.step.does}</b><Effect {...item} /></li>)}</ol></>}
        {(broken || !next) && <details><summary>For developers: the real calls</summary>
          <pre>{(broken ?? done).map(({ step: { call, later }, refused }) => `${call ? `${call[0]}(${call[1] ? `pick => ${call[1].pick}` : ''})` : `clock + ${later}, then list_matches()`}${refused ? `  -- refused: ${refused}` : ''}`).join('\n')}
            {broken && `\n\n-- taken out of the rules\n${story.cuts.map(([name, rule]) => `${name}: ${rule}`).join('\n')}`}</pre></details>}
      </section>
    </div>
  );
}

export default function How() {
  const [params] = useSearchParams();
  const story = STORIES.find(({ id }) => id === params.get('story')) ?? STORIES[0];
  const signedIn = useSession((s) => s.me !== null);
  const { practise, opening, error } = usePractice();
  const [stage, setStage] = useState(null);
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => { window.scrollTo(0, 0); }, [story]);

  useEffect(() => {
    let mine = null;
    let left = false;
    loadRules().then((database) => {
      mine = createStage(database);
      if (left) mine.close(); else setStage(mine);
    }, (failure) => { if (!left) setProblem(failure.message); });
    return () => { left = true; mine?.close(); };
  }, [attempt]);

  return (
    <div className="landing court court-coins">
      <header className="top"><div className="wrap"><Brand />
        <div className="top-end">{signedIn ? <Link className="button button-small" to="/matches">Go to my games</Link>
          : <button type="button" className="button button-small" onClick={practise} disabled={opening} aria-busy={opening}>{opening ? 'Getting ready…' : 'Try it now'}</button>}</div>
      </div></header>
      <main className="wrap">
        <h1>What happens to the coins?</h1>
        <p className="lead">These are the app’s real rules. Only Riya and the clock are pretend.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <nav className="chips stories" aria-label="Choose a story">{STORIES.map(({ id, title }) => <Link key={id} to={`/how?story=${id}`} aria-current={id === story.id ? 'true' : undefined}>{title}</Link>)}</nav>
        <Story key={story.id} story={story} stage={stage} problem={problem} onRetry={() => { setProblem(''); setAttempt(attempt + 1); }} />
        <section className="panel"><h2>And in a cup?</h2>
          <p>Whoever starts a cup is its referee. When two players do not agree, or one does not come, the referee says who won. That is why the referee cannot play. The winner of the cup gets all the coins, and if the cup is called off everyone gets theirs back.</p>
          <p className="quiet">All rules are in <span style={{ whiteSpace: 'nowrap' }}><a href={RULES}>files you can read</a>.</span> Coins are only for fun, never real money.</p></section>
      </main>
    </div>
  );
}
