// Draws the arena on the first page: a carrom board in the middle of full stands, seen from above.
import { GOAL, POCKET, POCKETS, STRIKER, inPockets, step } from './carrom.js';

const FRAME = 5.5; // everything is measured in hundredths of the board
const ROWS = 2;
const ROW = 13.6;
const FAN = 7.6; // half the size of one spectator
const FIRST = 50 + FRAME + 5.5; // from the middle to the first row
export const REACH = FIRST + ROWS * ROW + 1; // from the middle to the outer wall
const SKINS = ['#f3cda6', '#e3ae7e', '#c98a58', '#a86b3f', '#7d4b2b'];
const HAIRS = ['#1d1512', '#3b2417', '#241a2b', '#4a2a18'];
// Each side of the hall wears one colour, a shade darker in every other row, so it reads as two blocks
const YOURS = ['#ff9a57', '#f26a12'];
const HERS = ['#6d97ff', '#3567ee'];
const PIECES = { white: ['#fdeecb', '#caa066'], black: ['#33241d', '#0f0906'], red: ['#e5322b', '#8d130f'] };

const TAU = Math.PI * 2;
const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const sheet = (size) => Object.assign(document.createElement('canvas'), { width: size, height: size });

/** One spectator from above, looking to the right. Up: arms in the air. */
function drawFan(size, shirt, skin, hair, up) {
  const canvas = sheet(size);
  const g = canvas.getContext('2d');
  g.scale(size / 100, size / 100);
  if (up) { g.strokeStyle = shirt; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(46, 26); g.lineTo(74, 12); g.moveTo(46, 74); g.lineTo(74, 88); g.stroke(); disc(g, 78, 11, 8, skin); disc(g, 78, 89, 8, skin); }
  g.fillStyle = shirt; g.beginPath(); g.ellipse(44, 50, 25, 47, 0, 0, TAU); g.fill();
  disc(g, 52, 50, 23, skin);
  g.fillStyle = hair; g.beginPath(); g.arc(49, 50, 23, 0.85, TAU - 0.85); g.closePath(); g.fill();
  return canvas;
}

/** Points along a rounded square, evenly spaced, with the direction that looks at the board. */
function seats(half, corner, gap) {
  const side = 2 * (half - corner);
  const bend = (Math.PI / 2) * corner;
  const around = 4 * (side + bend);
  const count = Math.floor(around / gap);
  return Array.from({ length: count }, (_, i) => {
    let along = (i * around) / count;
    const quarter = Math.floor(along / (side + bend));
    along -= quarter * (side + bend);
    let [x, y, look] = [half, along - side / 2, Math.PI];
    if (along > side) {
      const angle = (along - side) / corner;
      [x, y, look] = [half - corner + Math.cos(angle) * corner, half - corner + Math.sin(angle) * corner, Math.PI + angle];
    }
    const turn = (quarter * Math.PI) / 2;
    return { x: x * Math.cos(turn) - y * Math.sin(turn), y: x * Math.sin(turn) + y * Math.cos(turn), look: look + turn };
  });
}

function crowd() {
  let n = 11;
  const next = (max) => { n = (n * 1103515245 + 12345) % 2147483648; return (n >>> 8) % max; };
  const fans = [];
  for (let row = 0; row < ROWS; row++) {
    for (const seat of seats(FIRST + (row + 0.5) * ROW, 14 + row * ROW, 13.6)) {
      if (Math.abs(seat.x) < 16 || (seat.x > 0 && Math.abs(seat.y) < 16)) continue; // the three gates
      const side = seat.y > 0 ? 0 : 1;
      fans.push({ ...seat, side, look: seat.look, shirt: row % 2, skin: next(5), hair: next(4), late: next(100) / 100, around: Math.atan2(seat.y, seat.x) });
    }
  }
  return fans;
}

function drawGround(size, u, ratio) {
  const canvas = sheet(size);
  const g = canvas.getContext('2d');
  g.translate(size / 2, size / 2);
  g.scale(u * ratio, u * ratio);
  const box = (half, corner, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(-half, -half, half * 2, half * 2, corner); g.fill(); };
  // Stands: a wall, then steps that get lighter towards the floor
  box(REACH, 45, '#04261a');
  const steps = ['#0a4a31', '#0d573a'];
  for (let row = ROWS - 1; row >= 0; row--) box(FIRST + (row + 1) * ROW, 14 + (row + 0.5) * ROW, steps[row]);
  // Behind each half of the crowd a solid block of its colour
  g.save();
  g.beginPath(); g.roundRect(-REACH + 1.5, -REACH + 1.5, 2 * REACH - 3, 2 * REACH - 3, 43); g.roundRect(-FIRST, -FIRST, 2 * FIRST, 2 * FIRST, 14); g.clip('evenodd');
  for (const [y, fill] of [[0, '#9c4008'], [-REACH, '#182f7c']]) { g.fillStyle = fill; g.fillRect(-REACH, y, 2 * REACH, REACH); }
  g.restore();
  g.fillStyle = '#12965a';
  g.fillRect(-13, -REACH + 1, 26, 2 * REACH - 2);
  g.fillRect(0, -13, REACH - 1, 26);
  box(FIRST, 14, '#12965a');
  g.strokeStyle = '#fff8ea'; g.lineWidth = 0.7; g.beginPath(); g.roundRect(-FIRST + 2, -FIRST + 2, 2 * FIRST - 4, 2 * FIRST - 4, 12); g.stroke();
  // The board
  box(50 + FRAME + 1, 4.5, '#04261a');
  box(50 + FRAME, 4, '#6b2a17');
  box(50 + FRAME - 1.6, 3, '#8a3a20');
  box(50, 0.8, '#f2c983');
  g.fillStyle = '#e9b96a';
  for (let y = -46; y < 50; y += 12) g.fillRect(-50, y, 100, 3.5);
  g.translate(-50, -50);
  for (const [x, y] of POCKETS) { disc(g, x, y, POCKET + 1, '#b5803f'); disc(g, x, y, POCKET, '#1b0c07'); }
  g.strokeStyle = '#9b3a1d'; g.lineWidth = 0.55; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    g.save(); g.translate(50, 50); g.rotate((i * Math.PI) / 2); g.translate(-50, -50);
    g.beginPath(); g.moveTo(22, 79.3); g.lineTo(78, 79.3); g.moveTo(22, 84.7); g.lineTo(78, 84.7); g.stroke();
    for (const x of [22, 78]) { disc(g, x, 82, 2.7, '#e5322b'); g.beginPath(); g.arc(x, 82, 2.7, 0, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(13, 87); g.lineTo(31, 69); g.stroke();
    g.beginPath(); g.arc(28.2, 71.8, 5, Math.PI * 1.02, Math.PI * 2.5); g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(50, 50, 14.5, 0, TAU); g.stroke();
  g.beginPath(); g.arc(50, 50, 13.4, 0, TAU); g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.fillStyle = i % 2 ? '#9b3a1d' : '#e5322b';
    g.beginPath(); g.moveTo(50 + Math.cos(a) * 13, 50 + Math.sin(a) * 13); g.lineTo(50 + Math.cos(a + 0.24) * 5, 50 + Math.sin(a + 0.24) * 5); g.lineTo(50 + Math.cos(a - 0.24) * 5, 50 + Math.sin(a - 0.24) * 5); g.fill();
  }
  return canvas;
}

export function createView(canvas, { still, onRest, onPocket }) {
  const g = canvas.getContext('2d');
  const fans = crowd();
  let ground, sprites, u, ratio, size;
  let game = null;
  let rolling = false;
  let spare = 0;
  let before = 0;
  let aim = null;
  let cheers = [];
  let sinking = []; // coins on their way down a pocket
  let hop = 0;
  let frame = 0;
  let last = 0;
  let seen = true;

  const build = () => {
    const width = canvas.clientWidth;
    if (!width) return;
    ratio = Math.min(2, window.devicePixelRatio || 1);
    size = Math.round(width * ratio);
    canvas.width = canvas.height = size;
    u = width / (REACH * 2);
    ground = drawGround(size, u, ratio);
    sprites = {};
    wake();
  };
  const sprite = (fan, up) => {
    const key = [fan.side, fan.shirt, fan.skin, fan.hair, up].join();
    return sprites[key] ??= drawFan(Math.ceil(FAN * 2 * u * ratio), (fan.side ? HERS : YOURS)[fan.shirt], SKINS[fan.skin], HAIRS[fan.hair], up);
  };

  const jump = (fan, now) => {
    let high = fan.hopAt && now - fan.hopAt < 420 ? Math.sin(((now - fan.hopAt) / 420) * Math.PI) * 0.6 : 0;
    for (const { side, at, long } of cheers) {
      const t = (now - at) / 1000;
      if (side === 'all') { // a wave goes round the stands
        const phase = (((t * 4.6 - fan.around) % TAU) + TAU) % TAU;
        if (phase < 1.3 && t < long) high = Math.max(high, Math.sin((phase / 1.3) * Math.PI));
      } else if (side === fan.side && t < long) high = Math.max(high, Math.abs(Math.sin(t * 8 + fan.late * 6)) * Math.min(1, (long - t) * 2));
    }
    return high;
  };

  const piece = (x, y, r, [face, edge], high = 1) => {
    disc(g, x + 0.5, y + 0.8, r, 'rgb(60 20 8 / .3)');
    disc(g, x, y, r * high, edge);
    disc(g, x, y, r * 0.86 * high, face);
    g.strokeStyle = edge; g.lineWidth = 0.35; g.beginPath(); g.arc(x, y, r * 0.5 * high, 0, TAU); g.stroke();
  };

  const paint = (now) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, size, size);
    g.drawImage(ground, 0, 0);
    g.setTransform(u * ratio, 0, 0, u * ratio, size / 2, size / 2);
    for (const fan of fans) {
      const high = still ? 0 : jump(fan, now);
      const half = FAN * (1 + high * 0.18);
      g.save();
      g.translate(fan.x + Math.cos(fan.look) * high * 1.6, fan.y + Math.sin(fan.look) * high * 1.6);
      g.rotate(fan.look);
      g.drawImage(sprite(fan, high > 0.35), -half, -half, half * 2, half * 2);
      g.restore();
    }
    if (!game) return;
    g.translate(-50, -50);
    for (const coin of sinking) {
      const gone = (now - coin.at) / 240;
      if (gone < 1) piece(coin.x + (coin.to[0] - coin.x) * gone, coin.y + (coin.to[1] - coin.y) * gone, coin.r * (1 - gone * 0.75), PIECES[coin.colour] ?? ['#fff8ea', '#0b7a47']);
    }
    for (const coin of game.coins) if (!coin.in) piece(coin.x, coin.y, coin.r, PIECES[coin.colour]);
    const { striker } = game;
    if (aim) {
      const [cos, sin] = [Math.cos(aim.angle), Math.sin(aim.angle)];
      const far = 14 + aim.power * 46;
      g.strokeStyle = '#7a1f0c'; g.lineWidth = 1.1; g.setLineDash([0.1, 3]); g.lineCap = 'round';
      g.beginPath(); g.moveTo(striker.x + cos * 6, striker.y + sin * 6); g.lineTo(striker.x + cos * far, striker.y + sin * far); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(striker.x + cos * (far + 3), striker.y + sin * (far + 3)); g.rotate(aim.angle);
      g.fillStyle = '#7a1f0c'; g.beginPath(); g.moveTo(3, 0); g.lineTo(-2, -2.8); g.lineTo(-2, 2.8); g.fill(); g.restore();
    }
    if (!striker.in) {
      piece(striker.x, striker.y, STRIKER, ['#fff8ea', game.turn ? '#2456e6' : '#f0600a']);
      disc(g, striker.x, striker.y, 1.3, game.turn ? '#2456e6' : '#f0600a');
    }
  };

  const tick = (now) => {
    frame = 0;
    const passed = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (rolling) {
      spare += passed;
      while (rolling && spare > 1 / 120) {
        spare -= 1 / 120;
        const there = [...game.coins, game.striker].filter((one) => !one.in);
        rolling = step(game, (kind) => {
          if (kind !== 'pocket' && kind !== 'foul') return;
          for (const one of there) if (one.in && !one.sunk) {
            one.sunk = true;
            const to = [...POCKETS].sort((a, b) => Math.hypot(a[0] - one.x, a[1] - one.y) - Math.hypot(b[0] - one.x, b[1] - one.y))[0];
            sinking.push({ ...one, to, at: now });
          }
          if (kind === 'pocket') { cheers.push({ side: game.turn, at: now, long: 1.6 }); onPocket(Math.min(GOAL, game.score[game.turn] + inPockets(game) - before)); }
        });
      }
      if (!rolling) { spare = 0; onRest(before); }
    }
    cheers = cheers.filter((cheer) => now - cheer.at < cheer.long * 1000);
    sinking = sinking.filter((coin) => now - coin.at < 240);
    if (!still && !aim && !rolling && now > hop) { hop = now + 1200; fans[Math.floor(Math.random() * fans.length)].hopAt = now; }
    paint(now);
    if (seen && (rolling || !still || sinking.length)) wake();
  };
  const wake = () => { if (!frame && ground) frame = requestAnimationFrame(tick); };

  const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; last = 0; if (seen) wake(); });
  const sized = new ResizeObserver(build);
  watch.observe(canvas);
  sized.observe(canvas);

  return {
    show(next) { game = next; wake(); },
    aimAt(next) { aim = next; wake(); },
    roll() { before = inPockets(game); aim = null; rolling = true; last = performance.now(); wake(); },
    cheer(side, long = 3) { if (!still) cheers.push({ side, at: performance.now(), long }); wake(); },
    close() { cancelAnimationFrame(frame); ground = null; watch.disconnect(); sized.disconnect(); }
  };
}
