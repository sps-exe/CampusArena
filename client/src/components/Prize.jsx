/** The gold coin in the middle of a board. Longer numbers get smaller letters. */
export default function Prize({ amount, label = 'to win' }) {
  if (!amount) return null;
  return <div className={`prize${amount > 9999 ? ' prize-longer' : amount > 999 ? ' prize-long' : ''}`}><strong>{amount.toLocaleString()}</strong><span>{label}</span></div>;
}
