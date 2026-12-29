/** The balance as piles of coins: one coin on the picture for every 25. */
export default function CoinPile({ amount }) {
  const count = Math.min(50, Math.ceil(amount / 25));
  const piles = Array.from({ length: Math.max(1, Math.ceil(count / 10)) }, (_, i) => Math.min(10, count - i * 10));
  return (
    <div className="piles" aria-hidden="true">{piles.map((height, i) => <div key={i}>{Array.from({ length: height }, (_, n) => <i key={n} style={{ animationDelay: `${i * 0.07 + n * 0.035}s` }} />)}</div>)}</div>
  );
}
