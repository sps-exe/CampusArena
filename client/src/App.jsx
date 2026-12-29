import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { reopenDemo, restoreSession, useSession } from './lib/api';
import Brand from './components/Brand';
import Layout from './components/Layout';
import Scene from './components/Scene';
import Landing from './pages/Landing';
import How from './pages/How';
import { LogIn, NewPassword, SignUp } from './pages/Account';
import Matches from './pages/Matches';
import NewMatch from './pages/NewMatch';
import Match from './pages/Match';
import Tournaments from './pages/Tournaments';
import NewTournament from './pages/NewTournament';
import Tournament from './pages/Tournament';
import Leaderboard from './pages/Leaderboard';
import Wallet from './pages/Wallet';
import Player from './pages/Player';
import NotFound from './pages/NotFound';

function PlayersOnly() {
  const { status, problem } = useSession();
  const { pathname, search } = useLocation();
  if (status === 'loading') return <main className="court court-play splash"><Brand /><Scene /><p className="page-loading" role="status"><span className="coin spin" aria-hidden="true" />Opening CampusArena…</p></main>;
  if (status === 'offline') return (
    <main className="court court-play splash"><Brand /><div className="wrap"><div className="empty"><Scene sad /><p>{problem || 'CampusArena does not answer right now. Check your internet and try again.'}</p>
      <div className="row row-center">{problem
        ? <button type="button" className="button button-main" onClick={reopenDemo}>Try again</button>
        : <><button type="button" className="button button-main" onClick={restoreSession}>Try again</button><button type="button" className="button" onClick={reopenDemo}>Practise instead</button></>}</div></div></div></main>
  );
  if (status === 'visitor') return <Navigate to="/login" state={{ from: pathname + search }} replace />;
  return <Layout><Outlet /></Layout>;
}

const TITLES = { how: 'What happens to the coins', matches: 'Play', tournaments: 'Cups', leaderboard: 'Winners', wallet: 'Coins', players: 'Player', login: 'Log in', signup: 'Sign up', 'new-password': 'New password' };

function NewPage() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const [, section, id] = pathname.split('/');
    const title = id === 'new' ? `Start a ${section === 'matches' ? 'game' : 'cup'}` : TITLES[section];
    document.title = title ? `${title} | CampusArena` : 'CampusArena';
  }, [pathname]);
  return null;
}

let restored = false;

export default function App() {
  const notice = useSession((s) => s.notice);
  useEffect(() => {
    if (!restored) restoreSession();
    restored = true;
  }, []);

  return (
    <BrowserRouter>
      <NewPage />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/how" element={<How />} />
        <Route path="/login" element={<LogIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/new-password" element={<NewPassword />} />
        <Route element={<PlayersOnly />}>
          <Route path="/matches" element={<Matches />} />
          <Route path="/matches/new" element={<NewMatch />} />
          <Route path="/matches/:id" element={<Match />} />
          <Route path="/tournaments" element={<Tournaments />} />
          <Route path="/tournaments/new" element={<NewTournament />} />
          <Route path="/tournaments/:id" element={<Tournament />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/players/:id" element={<Player />} />
        </Route>
        <Route path="/dashboard" element={<Navigate to="/matches" replace />} />
        <Route path="/lobbies/*" element={<Navigate to="/matches" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <div className={`notice${notice ? ' show' : ''}`} role="status">{notice}</div>
    </BrowserRouter>
  );
}
