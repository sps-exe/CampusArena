import { Link } from 'react-router-dom';

/** An arena from above that is also a C: two rows of stands with an open gate, and the prize in the middle. */
export const Mark = () => (
  <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="15" fill="#0b7d49" />
    <g fill="none" strokeWidth="7.500"><path d="M50.500 18.500A23 23 0 1 0 50.500 45.500" stroke="#ff7a26" /><path d="M41.800 22.400A13.700 13.700 0 1 0 41.800 41.600" stroke="#fffaf0" strokeWidth="6" /></g>
    <circle cx="33.500" cy="32" r="5.600" fill="#ffc21f" />
  </svg>
);

export default function Brand({ to = '/' }) {
  return <Link to={to} className="brand"><Mark /><span>CampusArena</span></Link>;
}
