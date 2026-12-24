import { createClient } from '@supabase/supabase-js';
import { create } from 'zustand';
import { forget, recall, remember } from './storage';
import { plainError } from './words';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const SESSION = 'campusarena-session';

// Links from emails bring their problem along in the address. Read it before Supabase clears it.
export const linkError = new URLSearchParams(location.hash.slice(1)).has('error')
  ? 'This link has expired or was already used. Ask for a new one below.' : '';

const supabase = url && key ? createClient(url, key, { auth: { storageKey: SESSION } }) : null;
let demo = null;
let visit = 0; // goes up at every login and logout, so late answers from before are ignored

const OFFLINE = 'CampusArena does not answer right now. Check your internet and try again.';

const AUTH_WORDS = {
  invalid_credentials: 'The email or the password is not right. Try again, or set a new password below.',
  email_not_confirmed: 'Open the link in the email we sent you first.',
  over_email_send_rate_limit: 'Too many emails were sent. Wait an hour and try again.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes and try again.',
  same_password: 'This is your old password. Choose a new one.',
  weak_password: 'This password is too easy to guess. Choose a longer one.',
  user_already_exists: 'This email already has an account. Log in instead.'
};

function explain(error) {
  if (error.code === 'P0001') return Object.assign(new Error(plainError(error.message)), { loggedOut: error.message === 'Log in first' }); // written for players in the SQL files
  if (demo) return new Error('Practice mode has stopped. Reload the page to start it again.');
  if (error.name === 'AuthSessionMissingError') return new Error('Open the link from your email first, or ask for a new one.');
  if (error.__isAuthError && error.status >= 400 && error.status < 500) return Object.assign(new Error(AUTH_WORDS[error.code] ?? error.message), { code: error.code });
  if (error.code?.startsWith('PGRST30')) return Object.assign(new Error('Your login has expired. Log in again.'), { loggedOut: true });
  if (error.code) return new Error('Something is broken on our side, not on yours. Please try again later.'); // the server did answer
  return new Error(OFFLINE);
}

// status: 'loading', 'visitor', 'player', 'demo' or 'offline'
export const useSession = create(() => ({ status: 'loading', me: null, notice: '', problem: '' }));

/** Runs one of the functions in supabase/migrations. */
export async function call(name, args = {}) {
  if (!demo && !supabase) throw new Error('Accounts are switched off here. You can still try the game from the first page.');
  try {
    if (demo) return await demo.call(name, args);
    const { data, error } = await supabase.rpc(name, args);
    if (error) throw error;
    return data;
  } catch (error) {
    if (error.code === '22P02') return null; // the address does not contain a real id
    const problem = explain(error);
    if (problem.loggedOut && !demo) await forgetLogin(problem.message);
    throw problem;
  }
}

export async function refreshMe() {
  const current = visit;
  const me = await call('get_me');
  if (current === visit) useSession.setState({ me, status: demo ? 'demo' : 'player' });
}

export function showNotice(notice) {
  useSession.setState({ notice });
  clearTimeout(showNotice.timer);
  showNotice.timer = setTimeout(() => useSession.setState({ notice: '' }), 4000);
}

/**
 * Loads a part of the app that is not in the first download. After an update on the server, a page that
 * was already open asks for files that are gone. It then loads the new version, once, instead of mixing both.
 */
export async function loadPart(open) {
  try {
    return await open();
  } catch (error) {
    console.error(error);
    let page;
    try {
      page = await (await fetch('/', { cache: 'no-store' })).text();
    } catch {
      throw new Error('There is no internet right now. Connect and try again.');
    }
    if (!page.includes(document.querySelector('script[type=module][src]').getAttribute('src'))) {
      const tried = recall('updated');
      remember('updated');
      if (!tried && recall('updated')) location.reload(); // without storage it could reload for ever
      throw new Error('CampusArena was just updated. Reload the page.', { cause: error });
    }
    throw new Error('This browser could not open the practice game. Close other tabs or try another browser.', { cause: error });
  }
}

let opening = null;

export function startDemo() {
  opening ??= (async () => {
    demo = await loadPart(async () => (await import('../demo/demo.js')).openDemo());
    visit++;
    remember('demo');
    forget('updated');
    await refreshMe();
  })().finally(() => { opening = null; });
  return opening;
}

/** Opens practice mode from a page inside the app, and says there why if it fails. */
export async function reopenDemo() {
  useSession.setState({ status: 'loading' });
  try {
    await startDemo();
    showNotice('Practice started again from the beginning.');
  } catch (error) {
    closeDemo();
    useSession.setState({ status: 'offline', me: null, problem: error.message });
  }
}

function closeDemo() {
  demo?.close();
  demo = null;
  forget('demo');
}

async function auth(action) {
  if (!supabase) throw new Error('Accounts are switched off here. You can still try the game from the first page.');
  const { data, error } = await action(supabase.auth);
  if (error) throw explain(error);
  return data;
}

async function enter() {
  closeDemo();
  visit++;
  await refreshMe();
}

export async function logIn(email, password) {
  await auth((a) => a.signInWithPassword({ email, password }));
  await enter();
}

const confirmed = { emailRedirectTo: `${location.origin}/matches` };

/** Returns true when the player still has to confirm the email address. */
export async function signUp({ email, password, name, college }) {
  const { session } = await auth((a) => a.signUp({ email, password, options: { data: { name, college }, ...confirmed } }));
  if (session) await enter();
  return !session;
}

export const resendConfirmation = (email) => auth((a) => a.resend({ type: 'signup', email, options: confirmed }));
export const sendResetLink = (email) => auth((a) => a.resetPasswordForEmail(email, { redirectTo: `${location.origin}/new-password` }));

export async function setPassword(password) {
  await auth((a) => a.updateUser({ password }));
  await enter();
}

async function forgetLogin(notice) {
  visit++;
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  forget(SESSION); // Supabase keeps it when its server does not answer
  useSession.setState({ status: 'visitor', me: null });
  if (notice) showNotice(notice);
}

export async function logOut() {
  visit++;
  if (demo) {
    closeDemo();
    return restoreSession(); // a real login from before the demo is still there
  }
  await forgetLogin();
}

export async function restoreSession() {
  if (recall('demo')) return reopenDemo();
  try {
    const { data, error } = supabase ? await supabase.auth.getSession() : { data: {} };
    if (data.session) return await refreshMe();
    if (error && !(error.status >= 400 && error.status < 500)) throw error;
    useSession.setState({ status: 'visitor', me: null });
  } catch (error) {
    if (!error.loggedOut) useSession.setState({ status: 'offline', me: null, problem: '' });
  }
}

supabase?.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT' && !demo) useSession.setState({ status: 'visitor', me: null });
});
