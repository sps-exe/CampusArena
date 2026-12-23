import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { call, logOut, refreshMe, useSession } from '../lib/api';
import { when } from '../lib/format';
import Brand from './Brand';

const PAGES = [['/matches', 'Matches'], ['/tournaments', 'Tournaments'], ['/leaderboard', 'Leaderboard'], ['/wallet', 'Wallet']];

function Notifications({ unseen }) {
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
    <div className="notifications" ref={box}>
      <button type="button" ref={bell} className="icon-button" onClick={toggle} aria-expanded={open} aria-label={unseen ? `Notifications, ${unseen} new` : 'Notifications'}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4z" /><path d="M10 22h4" strokeLinecap="round" />
        </svg>
        {unseen > 0 && <span className="count">{unseen > 9 ? '9+' : unseen}</span>}
      </button>
      {open && (
        <div className="popover">
          <h2>Notifications</h2>
          {error && <p className="error">{error}</p>}
          {items?.length === 0 && <p>Nothing yet. You will hear when someone joins your match.</p>}
          <ul>{items?.map((item) => (
            <li key={item.id} className={item.seen ? '' : 'new'}>
              <Link to={item.path} onClick={close}>{item.message}<time>{when(item.at)}</time></Link>
            </li>
          ))}</ul>
        </div>
      )}
    </div>
  );
}

export default function Layout({ children }) {
  const { me, status } = useSession();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === 'visible' && refreshMe().catch(() => {}), 15_000);
    return () => clearInterval(timer);
  }, []);

  const leave = async (to) => {
    await logOut();
    navigate(to);
  };

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      {status === 'demo' && (
        <div className="demo-bar">
          <p>This is a demo with made-up players.</p>
          <button type="button" onClick={() => leave('/')}>Leave the demo</button>
        </div>
      )}
      <header className="top">
        <div className="wrap">
          <Brand to="/matches" />
          <nav aria-label="Main">{PAGES.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}</nav>
          <div className="top-end">
            <Link className="balance" to="/wallet" aria-label={`Wallet, ${me.credits} credits`}><span className="coin" aria-hidden="true" />{me.credits.toLocaleString()}</Link>
            <Notifications key={pathname} unseen={me.unseen} />
            <Link className="disc disc-small" to={`/players/${me.id}`} aria-label="Your profile">{me.name[0].toUpperCase()}</Link>
          </div>
        </div>
      </header>
      <main id="main" className="wrap">{children}</main>
    </>
  );
}
