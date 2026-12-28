import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Count from './Count';

function Balance({ from, to }) {
  const [now, setNow] = useState(from);
  useEffect(() => { const timer = setTimeout(() => setNow(to), 300); return () => clearTimeout(timer); }, [to]);
  return <Count value={now} />;
}

/** What just happened to the coins, why, and what would go wrong without that rule. */
export default function Replay({ replay }) {
  if (!replay) return null;
  const { title, why, without, story, before, after, held } = replay;
  return (
    <aside className="replay" aria-label="What just happened">
      <h3>{title}</h3>
      {after !== undefined && <dl className="score">
        <div className={after > before ? 'up' : after < before ? 'down' : ''}><dt>You have</dt><dd>{before !== after && <s>{before.toLocaleString()}</s>}<Balance from={before} to={after} /></dd></div>
        {held !== null && <div className="in-middle"><dt>In the middle</dt><dd>{held.toLocaleString()}</dd></div>}
      </dl>}
      <p>{why}</p>
      <details><summary>What if this rule was missing?</summary><p>{without} {story && <Link to={`/how?story=${story}`}>Watch it go wrong</Link>}</p></details>
    </aside>
  );
}
