export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Sends a few gold coins from one element to another, in an arc. */
export function flyCoins(from, to, count = 7) {
  if (!from || !to || calm()) return;
  const [a, b] = [from, to].map((element) => element.getBoundingClientRect());
  if (!a.width || !b.width) return;
  const [x, y] = [a.left + a.width / 2, a.top + a.height / 2];
  const [dx, dy] = [b.left + b.width / 2 - x, b.top + b.height / 2 - y];
  for (let i = 0; i < count; i++) {
    const coin = Object.assign(document.createElement('span'), { className: 'coin coin-flying' });
    coin.style.left = `${x}px`;
    coin.style.top = `${y}px`;
    document.body.append(coin);
    const side = (i % 2 ? 1 : -1) * (12 + i * 5);
    coin.animate([
      { transform: 'translate(-50%, -50%) scale(.5)', opacity: 0 },
      { transform: `translate(calc(-50% + ${side}px), calc(-50% - ${18 + i * 4}px)) scale(1.1)`, opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${dx * 0.55 + side}px), calc(-50% + ${dy * 0.55 - 46}px)) scale(1.15)`, opacity: 1, offset: 0.65 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: 1 }
    ], { duration: 850, delay: i * 60, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'both' }).finished.finally(() => coin.remove());
  }
}
