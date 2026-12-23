import { Link } from 'react-router-dom';
import Brand from '../components/Brand';

export default function NotFound() {
  return <main className="wrap not-found"><Brand /><h1>Out of bounds</h1><p>There is no page at this address.</p><Link className="button button-main" to="/">Go to the start</Link></main>;
}
