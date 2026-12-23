import { Link } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { when } from '../lib/format';
import Load from '../components/Load';

const REASONS = { welcome: 'Welcome credits', top_up: 'Daily top-up', stake: 'Stake for', refund: 'Returned from', win: 'Won', entry: 'Entry fee for', prize_fund: 'Prize added to', prize: 'Prize from' };

export default function Wallet() {
  const me = useSession((s) => s.me);
  const wallet = useData('my_wallet');
  const { run, busy, error } = useAction(wallet.refresh);

  return (
    <>
      <div className="wallet-head">
        <h1>Wallet</h1>
        <p className="wallet-total"><span className="coin" aria-hidden="true" /><strong>{me.credits.toLocaleString()}</strong> credits</p>
        {me.canTopUp && <button type="button" className="button button-main" disabled={busy} onClick={() => run('claim_top_up', {}, '100 credits added')}>Top up 100 credits</button>}
        <p className="quiet">Credits are points inside CampusArena. They cannot be bought, sold or exchanged for money.</p>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      <Load from={wallet}>{(entries) => (
        <ul className="ledger">{entries.map((entry) => (
          <li key={entry.id}>
            <p>{REASONS[entry.kind]} {entry.path && <Link to={entry.path}>{entry.title}</Link>}<time>{when(entry.at)}</time></p>
            <strong className={entry.amount > 0 ? 'gain' : ''}>{entry.amount > 0 ? '+' : '−'}{Math.abs(entry.amount).toLocaleString()}</strong>
          </li>
        ))}</ul>
      )}</Load>
    </>
  );
}
