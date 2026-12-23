const PATHS = {
  play: <><rect x="2" y="7" width="20" height="12" rx="6" /><path d="M8 11v4M6 13h4M15.500 12h.01M18 14.500h.01" /></>,
  cup: <path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 15v4M8 20h8" />,
  winners: <path d="M9 20V6h6v14M3 20v-8h6M15 14h6v6M2 20h20" />,
  coins: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.500" /></>,
  bell: <path d="M6 17v-6a6 6 0 0 1 12 0v6l2 2H4zM10 22h4" />
};

export default function Icon({ name }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>;
}
