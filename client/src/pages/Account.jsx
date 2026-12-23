import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { logIn, sendResetLink, setPassword, signUp, useSession } from '../lib/api';
import { collegeOf, isCollegeEmail } from '../lib/colleges';
import Brand from '../components/Brand';
import Surface from '../components/Surface';

function useForm(submit) {
  const [state, setState] = useState({ busy: false, error: '', done: '' });
  const onSubmit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setState({ busy: true, error: '', done: '' });
    try {
      setState({ busy: false, error: '', done: await submit(values) || '' });
    } catch (error) {
      setState({ busy: false, error: error.message, done: '' });
    }
  };
  return { ...state, onSubmit };
}

function Shell({ title, game, children }) {
  return (
    <div className="account">
      <div className="account-form"><Brand /><main><h1>{title}</h1>{children}</main></div>
      <div className="account-side"><Surface game={game} /></div>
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
  const from = useLocation().state?.from ?? '/matches';
  const [forgot, setForgot] = useState(false);
  const form = useForm(async ({ email, password }) => {
    if (!forgot) return logIn(email.trim(), password);
    await sendResetLink(email.trim());
    return 'If that address has an account, a link to set a new password is on its way.';
  });
  if (status === 'player' || status === 'demo') return <Navigate to={from} replace />;

  return (
    <Shell title={forgot ? 'Set a new password' : 'Log in'} game="FIFA / EA FC">
      <form onSubmit={form.onSubmit}>
        <div className="field"><label htmlFor="email">College email</label><input id="email" name="email" type="email" required autoComplete="email" /></div>
        {!forgot && <Password />}
        {form.error && <p className="error" role="alert">{form.error}</p>}
        {form.done && <p className="success" role="status">{form.done}</p>}
        <button className="button button-main" disabled={form.busy}>{forgot ? 'Send the link' : form.busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p><button type="button" className="text-link" onClick={() => setForgot(!forgot)}>{forgot ? 'Back to log in' : 'Forgot your password?'}</button></p>
      <p>New here? <Link to="/signup">Sign up</Link> or <Link to="/">try the demo</Link>.</p>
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
    return mustConfirm && `Almost done. Open the link we sent to ${values.email.trim()} to finish.`;
  });
  if (status === 'player' || status === 'demo') return <Navigate to="/matches" replace />;

  return (
    <Shell title="Sign up" game="Table Tennis">
      {form.done ? <p className="success" role="status">{form.done}</p> : (
        <form onSubmit={form.onSubmit}>
          <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" required minLength={2} maxLength={40} autoComplete="name" /></div>
          <div className="field"><label htmlFor="email">College email</label>
            <input id="email" name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="email-hint" />
            <p id="email-hint" className="hint">Other players never see it.</p></div>
          <div className="field"><label htmlFor="college">College</label><input id="college" name="college" required minLength={2} maxLength={60} value={college ?? collegeOf(email)} onChange={(e) => setCollege(e.target.value)} /></div>
          <Password isNew />
          {form.error && <p className="error" role="alert">{form.error}</p>}
          <button className="button button-main" disabled={form.busy}>{form.busy ? 'Signing up…' : 'Sign up'}</button>
        </form>
      )}
      <p>Already playing? <Link to="/login">Log in</Link>. No college email? <Link to="/">Try the demo</Link>.</p>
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
      <form onSubmit={form.onSubmit}>
        <Password label="New password" isNew />
        {form.error && <p className="error" role="alert">{form.error}</p>}
        <button className="button button-main" disabled={form.busy}>Save password</button>
      </form>
      <p>Link expired? <Link to="/login">Ask for a new one</Link>.</p>
    </Shell>
  );
}
