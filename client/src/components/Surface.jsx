// The ground each game is played on, drawn from above on a 320 x 180 field.

const line = { fill: 'none', stroke: '#fff', strokeWidth: 2.5 };

function Chess() {
  const squares = [];
  for (let x = 0; x < 8; x++) for (let y = 0; y < 5; y++) if ((x + y) % 2) squares.push(<rect key={`${x}${y}`} x={x * 40} y={y * 40 - 10} width="40" height="40" />);
  // pawns wait in the corners, where no player or coin ever stands
  const pawn = (x, y, fill) => <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} fill={fill} stroke="#06281c" strokeWidth="2.500" strokeLinejoin="round"><path d="M-9 12h18l-3-6c-3-3-3-7-2-10h-8c1 3 1 7-2 10z" /><circle cy="-9" r="6.500" /></g>;
  return <><rect width="320" height="180" fill="#e4cda3" /><g fill="#a97b50">{squares}</g>{[22, 46, 274, 298].map((x) => pawn(x, 24, '#33241d'))}{[22, 46, 274, 298].map((x) => pawn(x, 154, '#fffaf0'))}</>;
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
  <rect width="320" height="180" fill="#123a63" />
  <path d="M0 180 70 96l44 40 60-74 62 66 34-30 50 60v22z" fill="#1b5288" />
  <g fill="#ffe2a0"><rect x="40" y="70" width="76" height="8" rx="4" /><rect x="204" y="70" width="76" height="8" rx="4" /><rect x="122" y="36" width="76" height="8" rx="4" /></g>
  <path d="M22 128h276l-30 30H52z" fill="#ff8a3c" /><path d="M22 128h276v7H22z" fill="#ffe2a0" />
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

// One big thing per game, drawn like a sticker, so a game can be picked without reading. Boards hide it
// (.art in styles.css), there the players and the coins are what matters.
const INK = '#06281c';
const ART = {
  'Chess': <path d="M128 138h68l-4-14c4-30-2-58-28-72l-4-16-12 12c-22 6-34 30-40 46l8 14 16-4 14-10c2 14-18 22-20 44z M118 138h88v14h-88z" fill="#33241d" />,
  'Table Tennis': <><path d="M140 108l-24 34 14 10 24-34z" fill="#c98a58" /><circle cx="165" cy="80" r="42" fill="#e5322b" /><circle cx="218" cy="120" r="15" fill="#fff" /></>,
  'Carrom': <><circle cx="136" cy="78" r="30" fill="#33241d" /><circle cx="188" cy="82" r="30" fill="#fdeecb" /><circle cx="160" cy="116" r="32" fill="#e5322b" /><circle cx="160" cy="116" r="14" fill="none" strokeWidth="4" /></>,
  'FIFA / EA FC': <><circle cx="160" cy="90" r="56" fill="#fff" /><path d="M160 66l23 17-9 27h-28l-9-27z" fill={INK} /><path d="M160 66V36M183 83l29-10M174 110l17 25M146 110l-17 25M137 83l-29-10" fill="none" /></>,
  'Valorant': <><g fill="none" stroke="#e5322b" strokeWidth="11"><circle cx="160" cy="90" r="42" /><path d="M160 28v40M160 112v40M98 90h40M182 90h40" /></g><circle cx="160" cy="90" r="7" fill="#e5322b" stroke="none" /></>,
  'BGMI / PUBG Mobile': <><path d="M96 82a64 56 0 0 1 128 0c-12-10-31-10-43 0-12-10-30-10-42 0-12-10-31-10-43 0z" fill="#ff7a26" /><path d="M96 82l52 46M224 82l-52 46M139 82l13 46M181 82l-13 46" fill="none" /><path d="M142 126h36v28h-36z" fill="#c98a58" /><path d="M142 140h36" fill="none" /></>,
  'Super Smash Bros': <><path d="M160 28l10 26 26-14-4 30 30 4-22 20 26 18-32 4 10 30-28-14-16 24-14-26-28 12 8-30-32-6 26-18-20-22 30-2-4-30 24 16z" fill="#ffc21f" /><path d="M134 76h50a8 8 0 0 1 8 8v24a18 18 0 0 1-18 18h-30a14 14 0 0 1-14-14V82z" fill="#e3ae7e" /><path d="M148 76v24M162 76v24M176 76v24M130 100h42" fill="none" /></>,
  'Mario Kart': <><path d="M96 118l8-30 32-6 12-26h30l6 30 36 10 6 22z" fill="#e5322b" /><circle cx="162" cy="54" r="17" fill="#f3cda6" /><path d="M144 52a18 18 0 0 1 36 0z" fill="#2350d8" /><g fill="#33241d"><circle cx="116" cy="124" r="24" /><circle cx="204" cy="124" r="24" /></g><g fill="#fffaf0"><circle cx="116" cy="124" r="8" /><circle cx="204" cy="124" r="8" /></g></>,
  'Custom': <><circle cx="160" cy="90" r="56" fill="#ffc21f" /><path d="M141 75c0-26 40-26 40-1 0 16-21 15-21 32" fill="none" strokeWidth="13" strokeLinecap="round" /><circle cx="160" cy="125" r="8" fill={INK} stroke="none" /></>
};

const SURFACES = {
  'Chess': Chess, 'Table Tennis': TableTennis, 'Carrom': Carrom, 'FIFA / EA FC': Football, 'Valorant': Valorant,
  'BGMI / PUBG Mobile': Battleground, 'Super Smash Bros': Smash, 'Mario Kart': Kart, 'Custom': Court
};

export default function Surface({ game }) {
  const Ground = SURFACES[game] ?? Court;
  return <svg className="surface" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Ground /><g className="art" stroke={INK} strokeWidth="5" strokeLinejoin="round"><circle cx="160" cy="90" r="74" fill="#fffaf0" />{ART[game] ?? ART.Custom}</g></svg>;
}
