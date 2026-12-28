import { useCallback, useEffect, useRef, useState } from 'react';
import { call, refreshMe, showNotice, useSession } from './api';
import { flyCoins } from './motion';
import { explain, explained } from './why';

/** Loads data and keeps it fresh while the page is visible. */
export function useData(name, args = {}, every = 10_000) {
  const key = JSON.stringify([name, args]);
  const [state, setState] = useState({ key, data: undefined, error: '' });
  const latest = useRef(0);
  const waiting = useRef(0);

  const refresh = useCallback(async () => {
    const run = ++latest.current;
    const [fn, params] = JSON.parse(key);
    waiting.current++;
    try {
      const data = await call(fn, params);
      if (run === latest.current) setState({ key, data, error: '' });
    } catch (error) {
      if (run === latest.current) setState((old) => ({ key, data: old.key === key ? old.data : undefined, error: error.message }));
    } finally {
      waiting.current--;
    }
  }, [key]);

  useEffect(() => {
    const runs = latest;
    refresh();
    const onShow = () => document.visibilityState === 'visible' && !waiting.current && refresh();
    const timer = every && setInterval(onShow, every);
    document.addEventListener('visibilitychange', onShow);
    return () => {
      runs.current++;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, [refresh, every]);

  const current = state.key === key ? state : { data: undefined, error: '' };
  return { data: current.data, error: current.error, loading: current.data === undefined && !current.error, refresh };
}

const inHeader = () => document.querySelector('.balance .coin');
const inMiddle = () => document.querySelector('.match-page .prize');

/** Reads what the action did from the database, and shows it. */
async function replay(name, args, result, before) {
  const cup = args.cup ?? (name === 'create_tournament' ? result : null);
  const match = args.match ?? (name === 'create_match' ? result : null);
  const look = cup ? await call('get_tournament', { cup }) : match ? await call('get_match', { match }) : null;
  const { me } = useSession.getState();
  const shown = explain(name, { before, after: me.credits, look, args, me: me.id });
  useSession.setState({ replay: shown });
  if (me.credits < before) flyCoins(inHeader(), inMiddle());
  if (me.credits > before) flyCoins(inMiddle() ?? document.querySelector('.purse .piles'), inHeader(), 10);
}

/** Runs one action at a time, then updates the balance. Returns the result, or undefined if it failed. */
export function useAction(after) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);

  const run = async (name, args, done) => {
    if (running.current) return undefined;
    running.current = true;
    setBusy(true);
    setError('');
    const before = useSession.getState().me?.credits;
    try {
      const result = await call(name, args);
      if (done) showNotice(done);
      await Promise.all([refreshMe(), after?.()]).catch(() => {}); // the action itself worked
      if (explained(name)) await replay(name, args, result, before).catch(() => {});
      return result || true;
    } catch (failure) {
      setError(failure.message);
      return undefined;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  return { run, busy, error };
}
