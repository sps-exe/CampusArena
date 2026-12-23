import { Link } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { when } from '../lib/format';
import Load from '../components/Load';

const REASONS = { welcome: 'A welcome present', top_up: 'Free coins', stake: 'You joined', refund: 'You got back from', win: 'You won', entry: 'You joined', prize_fund: 'You added to the prize of', prize: 'You won' };

export default function Wallet() {
  const me = useSession((s) => s.me);
  const wallet = useData('my_wallet');
  const { run, busy, error } = useAction(wallet.refresh);

  return (
    <>
      <h1>Your coins</h1>
      <div className="split">
        <section className="panel purse"><span className="coin" aria-hidden="true" /><strong>{me.credits.toLocaleString()}</strong>
          {me.canTopUp && <button type="button" className="button button-main button-big" disabled={busy} onClick={() => run('claim_top_up', {}, 'You got 100 coins!')}>Get 100 free coins</button>}
          {error && <p className="error" role="alert">{error}</p>}</section>
        <section className="panel"><h2>How do I get coins?</h2><ul className="facts"><li><strong>Win</strong>The winner of a game gets all its coins.</li><li><strong>Run out</strong>With fewer than 100 coins you can get 100 free ones here, once a day.</li><li><strong>No money</strong>Coins are only for fun. You cannot buy or sell them.</li></ul></section>
      </div>
      <section><h2>What happened to your coins</h2><Load from={wallet}>{(entries) => <ul className="ledger">{entries.map((entry) => (
        <li key={entry.id}><p>{REASONS[entry.kind]} {entry.path && <Link to={entry.path}>{entry.title}</Link>}<time>{when(entry.at)}</time></p><strong className={entry.amount > 0 ? 'gain' : ''}>{entry.amount > 0 ? '+' : '−'}{Math.abs(entry.amount).toLocaleString()}</strong></li>
      ))}</ul>}</Load></section>
    </>
  );
}
