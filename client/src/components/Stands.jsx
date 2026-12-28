// The people who watch a game: a stand above and below the board. The left side cheers for orange, the right for blue.
const LEFT = ['#ff7a26', '#ffc21f', '#ff7a26', '#fffaf0'];
const RIGHT = ['#2f63f0', '#fffaf0', '#2f63f0', '#7fb0ff'];
const SKINS = ['#e3ae7e', '#a86b3f', '#f3cda6', '#7d4b2b', '#c98a58'];
const HAIRS = ['#1d1512', '#3b2417', '#22181c'];

function Stand({ down }) {
  const fans = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 26 - row; i++) {
    const n = (i * 7 + row * 13 + (down ? 5 : 0)) % 31;
    if (n === 11) continue; // an empty seat
    const x = 15 + i * 24.4 + row * 12.2;
    fans.push(
      <g key={`${row}-${i}`} transform={`translate(${x} ${14 + row * 22})`}><g className="fan" style={{ animationDelay: `${(x / 640) * 0.9 + row * 0.07}s` }}>
        <ellipse cy={down ? 3 : -3} rx="10.500" ry="6.500" fill={(x < 320 ? LEFT : RIGHT)[n % 4]} /><circle r="6.200" fill={SKINS[n % 5]} /><path d={down ? 'M-6.200 0a6.200 6.200 0 0 0 12.400 0z' : 'M-6.200 0a6.200 6.200 0 0 1 12.400 0z'} fill={HAIRS[n % 3]} />
      </g></g>
    );
  }
  return <svg className="stand" viewBox="0 0 640 50" aria-hidden="true"><path d="M0 25h640" stroke="#fffaf0" strokeOpacity=".14" strokeWidth="1.500" />{fans}</svg>;
}

export default function Stands({ cheer, children }) {
  return <div className={`stadium${cheer ? ' cheer' : ''}`}><Stand />{children}<Stand down /></div>;
}
