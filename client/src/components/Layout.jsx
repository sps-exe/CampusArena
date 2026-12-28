import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { call, logOut, refreshMe, useSession } from '../lib/api';
import { when } from '../lib/format';
import { plainNews } from '../lib/words';
import Brand from './Brand';
import Count from './Count';
import Face from './Face';
import HowItWorks from './HowItWorks';
import Icon from './Icon';

const COURTS = { tournaments: 'cups', leaderboard: 'winners', wallet: 'coins' };
const PAGES = [['/matches', 'Play', 'play'], ['/tournaments', 'Cups', 'cup'], ['/leaderboard', 'Winners', 'winners'], ['/wallet', 'Coins', 'coins']];

function News({ unseen }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const box = useRef(null);
  const bell = useRef(null);
  const open = items !== null || error !== '';
  const close = () => { setItems(null); setError(''); };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      close();
      bell.current.focus();
    };
    const onPointer = (event) => !box.current.contains(event.target) && close();
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onPointer); };
  }, [open]);

  const toggle = async () => {
    if (open) return close();
    try {
      setItems(await call('my_notifications'));
      await refreshMe();
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <div className="news" ref={box}>
      <button type="button" ref={bell} className="icon-button" onClick={toggle} aria-expanded={open} aria-label={unseen ? `News, ${unseen} new` : 'News'}>
        <Icon name="bell" />{unseen > 0 && <span className="count">{unseen > 9 ? '9+' : unseen}</span>}
      </button>
      {open && (
        <div className="popover">
          <h2>News</h2>
          {error && <p className="error">{error}</p>}
          {items?.length === 0 && <p>No news yet. You will see it here when someone joins your game.</p>}
          <ul>{items?.map((item) => <li key={item.id} className={item.seen ? '' : 'new'}><Link to={item.path} onClick={close}>{plainNews(item)}<time>{when(item.at)}</time></Link></li>)}</ul>
        </div>
      )}
    </div>
  );
}

// The first click of a double click can change the page, and the second must not press what appears there.
const ignoreSecondClick = (event) => {
  if (event.detail < 2 || !event.target.closest('a, button')) return;
  event.preventDefault();
  event.stopPropagation();
};

export default function Layout({ children }) {
  const { me, status } = useSession();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const help = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === 'visible' && refreshMe().catch(() => {}), 15_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={`app court court-${COURTS[pathname.split('/')[1]] ?? 'play'}`}>
      <a className="skip" href="#main">Skip to content</a>
      {status === 'demo' && <div className="demo-bar"><p>Practice mode<span className="wide">: the other players are pretend.</span></p><button type="button" onClick={async () => { await logOut(); navigate('/'); }}>Stop<span className="wide"> practising</span></button></div>}
      <header className="top"><div className="wrap">
        <Brand to="/matches" />
        <nav aria-label="Main">{PAGES.map(([to, label, icon]) => <NavLink key={to} to={to} className={`tab-${icon}`}><Icon name={icon} />{label}</NavLink>)}</nav>
        <div className="top-end">
          <button type="button" className="icon-button help-button" onClick={() => help.current.showModal()} aria-label="How does this work?">?</button>
          <News key={pathname} unseen={me.unseen} />
          <Link className="balance" to="/wallet" aria-label={`You have ${me.credits} coins`}><span className="coin" aria-hidden="true" /><Count value={me.credits} delay={350} /></Link>
          <Link className="my-face" to={`/players/${me.id}`} aria-label="My page"><Face player={me} /></Link>
        </div>
      </div></header>
      <main id="main" className="wrap" key={pathname} onClickCapture={ignoreSecondClick}>{children}</main>
      <dialog ref={help} aria-labelledby="help-title" onClick={(event) => event.target === help.current && help.current.close()}>
        <h2 id="help-title" tabIndex={-1} autoFocus>How does this work?</h2><HowItWorks />
        <p className="after-how"><Link to="/how">What if you do not agree, or someone does not come?</Link></p>
        <form method="dialog"><button className="button button-main">Got it</button></form>
      </dialog>
    </div>
  );
}
