import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { restoreSession, useSession } from './lib/api';
import Layout from './components/Layout';
import Landing from './pages/Landing';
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
  const status = useSession((s) => s.status);
  const { pathname } = useLocation();
  if (status === 'loading') return <p className="page-loading" role="status">Opening CampusArena…</p>;
  if (status === 'visitor') return <Navigate to="/login" state={{ from: pathname }} replace />;
  return <Layout><Outlet /></Layout>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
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
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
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
