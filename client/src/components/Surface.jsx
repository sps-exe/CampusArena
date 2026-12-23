// The ground each game is played on, drawn from above on a 320 x 180 field.

const line = { fill: 'none', stroke: '#fff', strokeWidth: 2.5 };

function Chess() {
  const squares = [];
  for (let x = 0; x < 8; x++) for (let y = 0; y < 5; y++) if ((x + y) % 2) squares.push(<rect key={`${x}${y}`} x={x * 40} y={y * 40 - 10} width="40" height="40" />);
  return <><rect width="320" height="180" fill="#e4cda3" /><g fill="#a97b50">{squares}</g></>;
}

const TableTennis = () => <>
  <rect width="320" height="180" fill="#1c4f8f" />
  <rect x="14" y="14" width="292" height="152" {...line} fill="#2463ad" />
  <path d="M14 90h292" {...line} strokeWidth="1.5" />
  <path d="M160 4v172" stroke="#0e2d55" strokeWidth="5" /><path d="M160 4v172" stroke="#fff" strokeWidth="2" strokeDasharray="3 3" />
</>;

const Carrom = () => <>
  <rect width="320" height="180" fill="#4b2417" />
  <rect x="10" y="10" width="300" height="160" fill="#e6bd80" />
  <g fill="#22120c"><circle cx="20" cy="20" r="9" /><circle cx="300" cy="20" r="9" /><circle cx="20" cy="160" r="9" /><circle cx="300" cy="160" r="9" /></g>
  <g fill="none" stroke="#7c3322" strokeWidth="1.8">
    <path d="M70 34h180M70 41h180M70 139h180M70 146h180M44 58v64M51 58v64M269 58v64M276 58v64" />
    <circle cx="160" cy="90" r="40" /><circle cx="160" cy="90" r="33" />
    <path d="m34 34 32 26M286 34l-32 26M34 146l32-26M286 146l-32-26" />
  </g>
  <g fill="#b3261e"><circle cx="70" cy="37.500" r="4" /><circle cx="250" cy="37.500" r="4" /><circle cx="70" cy="142.500" r="4" /><circle cx="250" cy="142.500" r="4" /></g>
</>;

const Football = () => <>
  <rect width="320" height="180" fill="#3b8640" />
  <g fill="#44944a">{[0, 2, 4, 6].map((i) => <rect key={i} x={i * 40} width="40" height="180" />)}</g>
  <g {...line}><rect x="10" y="10" width="300" height="160" /><path d="M160 10v160" /><circle cx="160" cy="90" r="34" />
    <path d="M10 45h42v90H10M310 45h-42v90h42M10 70h16v40H10M310 70h-16v40h16" /></g>
</>;

const Valorant = () => <>
  <rect width="320" height="180" fill="#2f3f4c" />
  <g fill="#4d6372"><path d="M14 24h92v34h34v-34h56v26h34V24h76v58h-30v26h30v48h-70v-30h-40v30H126v-32H84v32H14v-58h30V84H14z" /></g>
  <g fill="#2f3f4c"><rect x="68" y="76" width="26" height="26" /><rect x="226" y="78" width="26" height="24" /><rect x="136" y="84" width="16" height="12" /><rect x="168" y="84" width="16" height="12" /></g>
  <g fill="none" stroke="#ff8f86" strokeWidth="2.500"><rect x="24" y="34" width="34" height="34" /><rect x="262" y="112" width="34" height="34" /></g>
</>;

const Battleground = () => <>
  <rect width="320" height="180" fill="#879158" />
  <path d="M0 126c50-26 84 18 130 4s62-54 116-50 52-20 74-22v122H0z" fill="#767f49" />
  <g fill="none" stroke="#5e6638" strokeWidth="1.500"><path d="M26 52c18-30 74-34 92-8s-20 52-52 50-52-22-40-42z" /><path d="M44 54c12-16 44-18 56-4s-14 30-34 28-30-12-22-24z" /><path d="M206 132c14-22 62-26 78-6s-12 40-40 40-50-14-38-34z" /></g>
  <path d="M-4 30C80 14 118 84 180 78S270 20 326 26" fill="none" stroke="#cbbd8c" strokeWidth="7" />
  <circle cx="160" cy="90" r="78" fill="none" stroke="#fff" strokeWidth="2.500" />
  <circle cx="176" cy="84" r="118" fill="none" stroke="#2f6fd6" strokeWidth="3" />
</>;

const Smash = () => <>
  <rect width="320" height="180" fill="#33285c" />
  <path d="M0 180 70 96l44 40 60-74 62 66 34-30 50 60v22z" fill="#42356f" />
  <g fill="#c9b8f2"><rect x="40" y="70" width="76" height="8" rx="4" /><rect x="204" y="70" width="76" height="8" rx="4" /><rect x="122" y="36" width="76" height="8" rx="4" /></g>
  <path d="M22 128h276l-30 30H52z" fill="#8f7bd0" /><path d="M22 128h276v7H22z" fill="#c9b8f2" />
</>;

const Kart = () => <>
  <rect width="320" height="180" fill="#5c9a48" />
  <rect x="12" y="12" width="296" height="156" rx="78" fill="#f1ede6" />
  <rect x="12" y="12" width="296" height="156" rx="78" fill="none" stroke="#c8202f" strokeWidth="6" strokeDasharray="14 14" />
  <rect x="17" y="17" width="286" height="146" rx="73" fill="#50545c" />
  <rect x="112" y="72" width="96" height="36" rx="18" fill="#5c9a48" stroke="#f1ede6" strokeWidth="4" />
  <g fill="#fff">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${152 + (i % 2) * 8} ${110 + i * 8.6}h8v8.600h-8z`} />)}</g>
</>;

const Court = () => <>
  <rect width="320" height="180" fill="#b8552f" />
  <rect x="16" y="16" width="288" height="148" {...line} fill="#1f7a78" />
  <g {...line}><path d="M160 16v148M16 32h288M16 148h288M96 32v116M224 32v116M96 90h128" /></g>
</>;

const SURFACES = {
  'Chess': Chess, 'Table Tennis': TableTennis, 'Carrom': Carrom, 'FIFA / EA FC': Football, 'Valorant': Valorant,
  'BGMI / PUBG Mobile': Battleground, 'Super Smash Bros': Smash, 'Mario Kart': Kart, 'Custom': Court
};

export default function Surface({ game }) {
  const Ground = SURFACES[game] ?? Court;
  return <svg className="surface" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Ground /></svg>;
}
