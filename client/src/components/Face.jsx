// A little face for every player, always the same for the same player. It is picked from the name
// without guessing anything about the person, so the hair is short or under a cap for everyone.
const SHIRTS = ['#2f7de1', '#f08a24', '#1f9d63', '#8a56d8', '#e0559a', '#14a3b8', '#d9a400', '#5b6fd6'];
const SKINS = ['#f3cda6', '#e3ae7e', '#c98a58', '#a86b3f', '#7d4b2b'];
const HAIRS = ['#22181c', '#3b2417', '#5a3420', '#17203a'];

const STYLES = [
  <path key="0" d="M17 29c-2-14 6-20 15-20s17 6 15 20c-2-7-6-10-10-11-6 3-14 3-17 2-2 2-3 5-3 9z" />,
  <path key="1" d="M17 22c0-9 6-14 15-14s15 5 15 13l9 1.500v3.500H17z" />,
  <path key="2" d="M17 28c-3-6 0-10 3-11 0-4 5-7 9-5 3-4 10-3 11 1 5-1 9 5 7 9 2 2 1 5-1 7-1-5-4-8-8-9-6 2-13 2-17 0-3 2-4 4-4 8z" />,
  <path key="3" d="M16 25c0-10 7-16 16-16s16 6 16 16c-5-2-11-3-16-3s-11 1-16 3z" />,
  <path key="4" d="M17 27c0-11 7-17 16-17 8 0 15 5 14 17-2-4-4-6-6-7-8 0-15-2-18-5-1 5-3 8-6 12z" />
];

function numberOf(text) {
  let n = 7;
  for (const letter of text) n = (n * 31 + letter.codePointAt(0)) >>> 0;
  return n;
}

export default function Face({ player, mood = 'happy' }) {
  const n = numberOf(player.name);
  return (
    <svg className="face" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill="#fff" /><circle cx="32" cy="32" r="32" fill={SHIRTS[n % 8]} opacity=".3" />
      <path d="M8 53a26 26 0 0 1 48 0 32 32 0 0 1-48 0z" fill={SHIRTS[n % 8]} />
      <circle cx="32" cy="30" r="15" fill={SKINS[(n >>> 3) % 5]} />
      <g fill={HAIRS[(n >>> 6) % 4]}>{STYLES[(n >>> 8) % 5]}</g>
      <g fill="#1d2550"><circle cx="26.500" cy="31" r="2" /><circle cx="37.500" cy="31" r="2" /></g>
      <path d={mood === 'sad' ? 'M27 40q5-4 10 0' : 'M26 36.500q6 6 12 0'} fill="none" stroke="#1d2550" strokeWidth="2.200" strokeLinecap="round" />
    </svg>
  );
}
