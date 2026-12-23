import { createClient } from '@supabase/supabase-js';
import { create } from 'zustand';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;
let demo = null;

const OFFLINE = 'The CampusArena server could not be reached. Check your connection and try again.';
const explain = (error) => new Error(/fetch|network/i.test(error.message) || !error.message ? OFFLINE : error.message);

// status: 'loading', 'visitor', 'player' or 'demo'
export const useSession = create(() => ({ status: 'loading', me: null, notice: '' }));

/** Runs one of the functions in supabase/migrations. */
export async function call(name, args = {}) {
  if (demo) return demo.call(name, args);
  if (!supabase) throw new Error('Accounts are not set up on this copy of CampusArena. Try the demo instead.');
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw explain(error);
  return data;
}

export async function refreshMe() {
  const me = await call('get_me');
  useSession.setState({ me, status: demo ? 'demo' : 'player' });
}

export function showNotice(notice) {
  useSession.setState({ notice });
  clearTimeout(showNotice.timer);
  showNotice.timer = setTimeout(() => useSession.setState({ notice: '' }), 4000);
}

export async function startDemo() {
  const { openDemo } = await import('../demo/demo.js');
  demo = await openDemo();
  sessionStorage.setItem('demo', '1');
  await refreshMe();
}

async function auth(action) {
  if (!supabase) throw new Error('Accounts are not set up on this copy of CampusArena. Try the demo instead.');
  const { data, error } = await action(supabase.auth);
  if (error) throw explain(error);
  return data;
}

export async function logIn(email, password) {
  await auth((a) => a.signInWithPassword({ email, password }));
  await refreshMe();
}

/** Returns true when the player still has to confirm the email address. */
export async function signUp({ email, password, name, college }) {
  const { session } = await auth((a) => a.signUp({ email, password, options: { data: { name, college }, emailRedirectTo: `${location.origin}/matches` } }));
  if (session) await refreshMe();
  return !session;
}

export const sendResetLink = (email) => auth((a) => a.resetPasswordForEmail(email, { redirectTo: `${location.origin}/new-password` }));
export const setPassword = (password) => auth((a) => a.updateUser({ password }));

export async function logOut() {
  if (demo) {
    demo.close();
    demo = null;
    sessionStorage.removeItem('demo');
  } else {
    await supabase?.auth.signOut();
  }
  useSession.setState({ status: 'visitor', me: null });
}

export async function restoreSession() {
  try {
    if (sessionStorage.getItem('demo')) return await startDemo();
    const { data } = supabase ? await supabase.auth.getSession() : { data: {} };
    if (data.session) return await refreshMe();
  } catch (error) {
    showNotice(error.message);
  }
  useSession.setState({ status: 'visitor', me: null });
}

supabase?.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT' && !demo) useSession.setState({ status: 'visitor', me: null });
});
