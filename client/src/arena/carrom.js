// The little carrom game on the first page: physics, turns and Riya's shots. No drawing in here.
// The board is 100 x 100. Side 0 (you) shoots from below, side 1 (Riya) from above.

export const COIN = 3.1;
export const STRIKER = 4.2;
export const POCKET = 5;
export const POCKETS = [[4.6, 4.6], [95.4, 4.6], [4.6, 95.4], [95.4, 95.4]];
export const GOAL = 3; // coins in a pocket to win
export const FASTEST = 250;
const SLOWING = 85; // speed lost every second
const STEP = 1 / 120;

export function newGame() {
  const coins = [{ x: 50, y: 50, colour: 'red' }];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + 0.35;
    coins.push({ x: 50 + Math.cos(angle) * 6.6, y: 50 + Math.sin(angle) * 6.6, colour: i % 2 ? 'black' : 'white' });
  }
  const game = { coins: coins.map((coin) => ({ ...coin, vx: 0, vy: 0, r: COIN, mass: 1, in: false })), striker: null, turn: 0, score: [0, 0], winner: null };
  placeStriker(game);
  return game;
}

/** Puts the striker on the line of whoever plays, as near to the middle as the coins allow. */
export function placeStriker(game) {
  const y = game.turn === 0 ? 82 : 18;
  const free = (x) => game.coins.every((coin) => coin.in || Math.hypot(coin.x - x, coin.y - y) > COIN + STRIKER + 0.2);
  let x = 50;
  for (let away = 0; away <= 30 && !free(x); away += 1) x = free(50 + away) ? 50 + away : 50 - away;
  game.striker = { x, y, vx: 0, vy: 0, r: STRIKER, mass: 1.7, in: false };
}

export function shoot(game, angle, power) {
  const speed = FASTEST * Math.min(1, Math.max(0.12, power));
  game.striker.vx = Math.cos(angle) * speed;
  game.striker.vy = Math.sin(angle) * speed;
}

/** Moves everything a little. Calls hit(kind, speed) for sounds and cheers. Returns whether anything still moves. */
export function step(game, hit = () => {}) {
  const all = [...game.coins, game.striker].filter((piece) => !piece.in);
  for (const piece of all) {
    const speed = Math.hypot(piece.vx, piece.vy);
    if (!speed) continue;
    piece.x += piece.vx * STEP;
    piece.y += piece.vy * STEP;
    const slower = Math.max(0, speed - SLOWING * STEP) / speed;
    piece.vx *= slower;
    piece.vy *= slower;
    if (POCKETS.some(([x, y]) => Math.hypot(piece.x - x, piece.y - y) < POCKET)) {
      piece.in = true;
      piece.vx = piece.vy = 0;
      hit(piece === game.striker ? 'foul' : 'pocket', speed);
      continue;
    }
    for (const [at, v] of [['x', 'vx'], ['y', 'vy']]) {
      if (piece[at] < piece.r) { piece[at] = piece.r; piece[v] = Math.abs(piece[v]) * 0.82; hit('wall', speed); }
      if (piece[at] > 100 - piece.r) { piece[at] = 100 - piece.r; piece[v] = -Math.abs(piece[v]) * 0.82; hit('wall', speed); }
    }
  }
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i], all[j]];
      if (a.in || b.in) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const apart = Math.hypot(dx, dy) || 0.001;
      const deep = a.r + b.r - apart;
      if (deep <= 0) continue;
      const nx = dx / apart;
      const ny = dy / apart;
      const mass = a.mass + b.mass;
      a.x -= nx * deep * (b.mass / mass); a.y -= ny * deep * (b.mass / mass);
      b.x += nx * deep * (a.mass / mass); b.y += ny * deep * (a.mass / mass);
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing <= 0) continue;
      const push = (1.94 * closing) / mass;
      a.vx -= nx * push * b.mass; a.vy -= ny * push * b.mass;
      b.vx += nx * push * a.mass; b.vy += ny * push * a.mass;
      hit('coin', closing);
    }
  }
  return all.some((piece) => !piece.in && (piece.vx || piece.vy));
}

/** When everything lies still: counts, and says who plays next. Whoever pockets a coin plays again. */
export function endTurn(game, before) {
  const pocketed = game.coins.filter((coin) => coin.in).length - before;
  const foul = game.striker.in;
  game.score[game.turn] += pocketed;
  if (game.score[game.turn] >= GOAL) game.winner = game.turn;
  else if (!pocketed || foul) game.turn = 1 - game.turn;
  if (game.winner === null) placeStriker(game);
  return { pocketed, foul };
}

const copy = (game) => ({ ...game, score: [...game.score], coins: game.coins.map((coin) => ({ ...coin })), striker: { ...game.striker } });
export const inPockets = (game) => game.coins.filter((coin) => coin.in).length;

/** Tries a few shots in its head and takes the best one. More tries make a better player. */
export function chooseShot(game, tries, random = Math.random) {
  let best = null;
  for (let i = 0; i < tries; i++) {
    const left = game.coins.filter((coin) => !coin.in);
    const target = left[Math.floor(random() * left.length)];
    const angle = Math.atan2(target.y - game.striker.y, target.x - game.striker.x) + (random() - 0.5) * 0.16;
    const power = 0.55 + random() * 0.45;
    const trial = copy(game);
    shoot(trial, angle, power);
    for (let n = 0; n < 900 && step(trial); n++);
    const worth = inPockets(trial) - inPockets(game) - (trial.striker.in ? 1.5 : 0);
    if (!best || worth > best.worth) best = { angle, power, worth };
  }
  return best;
}
