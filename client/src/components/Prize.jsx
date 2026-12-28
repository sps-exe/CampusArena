/** The gold coin in the middle of a board. Longer numbers get smaller letters. */
export default function Prize({ amount, label = 'to win', gone }) {
  if (!amount) return null;
  return <div className={`prize${amount > 9999 ? ' prize-longer' : amount > 999 ? ' prize-long' : ''}${gone ? ' prize-gone' : ''}`}><strong>{amount.toLocaleString()}</strong><span>{gone ? 'won' : label}</span></div>;
}
