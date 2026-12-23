import { Link } from 'react-router-dom';

export default function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#c8202f" />
        <path d="M16 3v26M3 16h5M24 16h5" stroke="#fff" strokeWidth="2" /><circle cx="16" cy="16" r="7" fill="#c8202f" stroke="#fff" strokeWidth="2" />
      </svg>
      CampusArena
    </Link>
  );
}
