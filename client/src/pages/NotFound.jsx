import { Link } from 'react-router-dom';
import Brand from '../components/Brand';

export default function NotFound() {
  return <main className="wrap not-found"><Brand /><h1>Oops, wrong way!</h1><p>There is nothing here.</p><Link className="button button-main" to="/">Go back to the start</Link></main>;
}
