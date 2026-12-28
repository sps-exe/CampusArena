import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { linkError, logIn, resendConfirmation, sendResetLink, setPassword, signUp, useSession } from '../lib/api';
import { collegeOf, isCollegeEmail } from '../lib/colleges';
import Brand from '../components/Brand';
import Scene from '../components/Scene';
import Surface from '../components/Surface';

function useForm(submit) {
  const [state, setState] = useState({ busy: false, error: '', code: '', done: '' });
  const onSubmit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setState({ busy: true, error: '', done: '' });
    try {
      setState({ busy: false, error: '', done: await submit(values) || '' });
    } catch (error) {
      setState({ busy: false, error: error.message, code: error.code, done: '' });
    }
  };
  return { ...state, setState, onSubmit };
}

function Shell({ title, game, children }) {
  return (
    <div className="account court court-play">
      <div className="account-form"><Brand /><main><h1>{title}</h1>{children}</main></div>
      <div className="account-side"><Surface game={game} /><Scene /></div>
    </div>
  );
}

const Password = ({ label = 'Password', isNew }) => {
  const [shown, setShown] = useState(false);
  return (
    <div className="field"><label htmlFor="password">{label}</label>
      <div className="with-button">
        <input id="password" name="password" type={shown ? 'text' : 'password'} required minLength={isNew ? 8 : undefined} autoComplete={isNew ? 'new-password' : 'current-password'} aria-describedby={isNew ? 'password-hint' : undefined} />
        <button type="button" onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}</button>
      </div>
      {isNew && <p id="password-hint" className="hint">At least 8 characters.</p>}
    </div>
  );
};

export function LogIn() {
  const { status } = useSession();
  const wanted = useLocation().state?.from ?? '/matches';
  const from = wanted.startsWith('/players/') ? '/matches' : wanted; // it may be the page of whoever used this device before
  const [forgot, setForgot] = useState(false);
  const [email, setEmail] = useState('');
  const form = useForm(async ({ password }) => {
    if (!forgot) return logIn(email.trim(), password);
    await sendResetLink(email.trim());
    return 'If that address has an account, a link to set a new password is on its way.';
  });
  if (status === 'player') return <Navigate to={from} replace />;

  const resend = async () => {
    try {
      await resendConfirmation(email.trim());
      form.setState({ done: 'A new link is on its way.' });
    } catch (error) {
      form.setState({ error: error.message });
    }
  };

  return (
    <Shell title={forgot ? 'Set a new password' : 'Log in'} game="FIFA / EA FC">
      {linkError && !form.error && !form.done && <p className="error" role="alert">{linkError}</p>}
      <form onSubmit={form.onSubmit}>
        <div className="field"><label htmlFor="email">College email</label><input id="email" name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {!forgot && <Password />}
        {form.error && <p className="error" role="alert">{form.error}</p>}
        {form.done && <p className="success" role="status">{form.done}</p>}
        <button className="button button-main" disabled={form.busy} aria-busy={form.busy}>{forgot ? 'Send the link' : form.busy ? 'One moment…' : 'Log in'}</button>
      </form>
      {form.code === 'email_not_confirmed' && <p><button type="button" className="text-link" onClick={resend}>Send the confirmation link again</button></p>}
      <p><button type="button" className="text-link" onClick={() => setForgot(!forgot)}>{forgot ? 'Back to log in' : 'Forgot your password?'}</button></p>
      <p>New here? <Link to="/signup">Make an account</Link>.</p>
    </Shell>
  );
}

export function SignUp() {
  const { status } = useSession();
  const [email, setEmail] = useState('');
  const [college, setCollege] = useState(null);
  const form = useForm(async (values) => {
    if (!isCollegeEmail(values.email)) throw new Error('Use your college email address, such as one ending in .edu, .edu.in or .ac.in.');
    const mustConfirm = await signUp({ ...values, email: values.email.trim() });
    return mustConfirm && `Almost done. If ${values.email.trim()} is new here, a link to finish signing up is on its way. If it already has an account, log in instead.`;
  });
  if (status === 'player') return <Navigate to="/matches" replace />;

  return (
    <Shell title="Make an account" game="Table Tennis">
      {form.done ? <p className="success" role="status">{form.done}</p> : (
        <form onSubmit={form.onSubmit}>
          <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" required minLength={2} maxLength={40} autoComplete="name" /></div>
          <div className="field"><label htmlFor="email">College email</label>
            <input id="email" name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="email-hint" />
            <p id="email-hint" className="hint">The one from your college, ending in .edu or .ac.in. Other players never see it.</p></div>
          <div className="field"><label htmlFor="college">College</label><input id="college" name="college" required minLength={2} maxLength={60} value={college ?? collegeOf(email)} onChange={(e) => setCollege(e.target.value)} /></div>
          <Password isNew />
          {form.error && <p className="error" role="alert">{form.error}</p>}
          <button className="button button-main" disabled={form.busy} aria-busy={form.busy}>{form.busy ? 'One moment…' : 'Make my account'}</button>
        </form>
      )}
      <p>Have an account? <Link to="/login">Log in</Link>. No college email? <Link to="/">You can still try it</Link>.</p>
    </Shell>
  );
}

export function NewPassword() {
  const navigate = useNavigate();
  const form = useForm(async ({ password }) => {
    await setPassword(password);
    navigate('/matches');
  });
  return (
    <Shell title="Choose a new password" game="Carrom">
      {linkError && <p className="error" role="alert">{linkError.replace(' below', '')}</p>}
      <form onSubmit={form.onSubmit}>
        <Password label="New password" isNew />
        {form.error && <p className="error" role="alert">{form.error}</p>}
        <button className="button button-main" disabled={form.busy} aria-busy={form.busy}>Save password</button>
      </form>
      <p>Link expired? <Link to="/login">Ask for a new one</Link>.</p>
    </Shell>
  );
}
