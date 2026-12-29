import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COIN, chooseShot, endTurn, inPockets, newGame, shoot, step } from '../src/arena/carrom.js';

// The same "random" numbers every time.
const seeded = (n) => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
const play = (game, angle, power) => {
  const before = inPockets(game);
  shoot(game, angle, power);
  let steps = 0;
  while (step(game)) if (++steps > 2000) assert.fail('the coins never stop');
  return endTurn(game, before);
};

test('a carrom game always ends, with one winner who has three coins', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const random = seeded(seed);
    const game = newGame();
    let turns = 0;
    while (game.winner === null) {
      assert.ok(++turns < 200, `game ${seed} does not end`);
      const { angle, power } = chooseShot(game, 5, random);
      play(game, angle, power);
      for (const coin of game.coins) if (!coin.in) {
        assert.ok(coin.x >= COIN - 0.7 && coin.x <= 100.7 - COIN && coin.y >= COIN - 0.7 && coin.y <= 100.7 - COIN, 'coins stay on the board');
      }
    }
    assert.ok(game.score[game.winner] >= 3);
    assert.equal(game.score[0] + game.score[1], inPockets(game));
  }
});

test('whoever pockets a coin plays again, and a miss gives the turn away', () => {
  const game = newGame();
  play(game, Math.PI / 2, 0.12);
  assert.equal(game.turn, 1);
  game.coins[0] = { ...game.coins[0], x: 12, y: 12 };
  game.striker = { ...game.striker, x: 24, y: 24 };
  const result = play(game, -Math.PI * 0.75, 0.35);
  assert.ok(result.pocketed >= 1);
  assert.equal(game.turn, result.foul ? 0 : 1);
});
