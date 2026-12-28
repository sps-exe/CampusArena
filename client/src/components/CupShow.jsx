import { useState } from 'react';
import Face from './Face';

const NAMES = ['Riya', 'Arjun', 'Meera', 'Kabir', 'Tara', 'Nikhil', 'Zoya', 'Ishaan'];
// Who wins round one, round two and the final
const WINNERS = [[1, 2, 5, 6], [2, 5], [2]];
const SAY = ['Eight players. Who wins the cup?', 'Four are out. Four go on.', 'Two are left for the final!', 'Meera wins the cup and all the coins!'];

/** Where a player stands after some rounds, in percent of the picture. */
function place(player, round) {
  let reached = 0;
  while (reached < round && WINNERS[reached].includes(player)) reached++;
  const size = 2 ** reached;
  const slot = Math.floor(player / size);
  return { x: [10, 36, 62, 88][reached], y: ((slot + 0.5) * size * 100) / 8, out: reached < round };
}

function lines() {
  const d = [];
  for (let round = 0; round < 3; round++) {
    const size = 2 ** round;
    const [from, to] = [[10, 36, 62, 88][round], [10, 36, 62, 88][round + 1]];
    for (let i = 0; i < 8 / size; i += 2) {
      const [a, b] = [(i + 0.5) * size * 12.5, (i + 1.5) * size * 12.5];
      const middle = (from + to) / 2;
      d.push(`M${from} ${a}H${middle}V${b}H${from}M${middle} ${(a + b) / 2}H${to}`);
    }
  }
  return d.join('');
}

/** A cup in three presses: after every round the winners walk on. */
export default function CupShow() {
  const [round, setRound] = useState(0);
  return (
    <div className="cup-show">
      <div className="cup-tree">
        <svg className="cup-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={lines()} fill="none" vectorEffect="non-scaling-stroke" /></svg>
        <span className={`cup-prize${round === 3 ? ' taken' : ''}`} aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M13 6h22v13a11 11 0 0 1-22 0z" fill="#ffc21f" /><path d="M13 10H5c0 8 4 11 9 11M35 10h8c0 8-4 11-9 11" fill="none" stroke="#ffc21f" strokeWidth="4" /><path d="M21 29h6v7h7v6H14v-6h7z" fill="#e39a00" /></svg></span>
        {NAMES.map((name, i) => {
          const { x, y, out } = place(i, round);
          return <span key={name} className={`cup-player${out ? ' out' : ''}${round === 3 && !out ? ' champ' : ''}`} style={{ transform: `translate(${x}cqw, ${y}cqh)` }}><span><Face player={{ name }} mood={out ? 'sad' : 'happy'} /><b>{name}</b></span></span>;
        })}
      </div>
      <div className="cup-now"><p role="status">{SAY[round]}</p>
        <button type="button" className="button button-main" onClick={() => setRound((round + 1) % 4)}>{['Play the first round', 'Play the next round', 'Play the final', 'Start again'][round]}</button></div>
    </div>
  );
}
