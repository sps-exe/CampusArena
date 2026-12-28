import { Link } from 'react-router-dom';
import Brand from '../components/Brand';
import Scene from '../components/Scene';

export default function NotFound() {
  return <div className="court court-play not-found-page"><main className="wrap not-found"><Brand /><Scene sad /><h1>Out of bounds!</h1><p className="lead">There is nothing here.</p><Link className="button button-main" to="/">Go back to the start</Link></main></div>;
}
