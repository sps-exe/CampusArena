import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../lib/api';
import { useAction, useData } from '../lib/useData';
import { replayFor } from '../lib/why';
import { when } from '../lib/format';
import CoinPile from '../components/CoinPile';
import Count from '../components/Count';
import Load from '../components/Load';
import Replay from '../components/Replay';

// What happened, and the rule behind it
const REASONS = {
  welcome: ['A welcome present', 'Everyone starts with the same 500 coins, so nobody has a head start.'],
  top_up: ['Free coins', 'You had fewer than 100 coins, so you got 100 to keep playing.'],
  stake: ['You joined', 'The coins are held in the middle until the game is over. That way nobody can lose and then not pay.'],
  refund: ['You got back from', 'You left, or the game did not happen. Coins never stay stuck in a game.'],
  win: ['You won', 'More than half of the sides gave the same answer, so the held coins went to you.'],
  entry: ['You joined', 'The coins are held until the cup has a winner.'],
  prize_fund: ['You added to the prize of', 'The prize is held from the start, so the winner is sure to get it.'],
  prize: ['You won', 'You won the last game of the cup, so all its coins went to you.']
};
const FEW = 10;
const sum = (entries) => entries.reduce((total, entry) => total + entry.amount, 0);

function History({ entries }) {
  const [all, setAll] = useState(false);
  return <>
    <dl className="record record-two"><div><dt>Coins you got</dt><dd>{sum(entries.filter((entry) => entry.amount > 0)).toLocaleString()}</dd></div><div><dt>Coins you put in</dt><dd>{Math.abs(sum(entries.filter((entry) => entry.amount < 0))).toLocaleString()}</dd></div></dl>
    <ul className="ledger">{entries.slice(0, all ? undefined : FEW).map((entry) => (
      <li key={entry.id}><div><p>{REASONS[entry.kind][0]} {entry.path && <Link to={entry.path}>{entry.title}</Link>}<time>{when(entry.at)}</time></p>
        <details><summary>Why?</summary><p>{REASONS[entry.kind][1]}</p></details></div><strong className={entry.amount > 0 ? 'gain' : ''}>{entry.amount > 0 ? '+' : '−'}{Math.abs(entry.amount).toLocaleString()}</strong></li>
    ))}</ul>
    {!all && entries.length > FEW && <p className="more"><button type="button" className="button" onClick={() => setAll(true)}>Show {entries.length - FEW} more</button></p>}
  </>;
}

export default function Wallet() {
  const me = useSession((s) => s.me);
  const replay = replayFor(useSession((s) => s.replay));
  const wallet = useData('my_wallet');
  const { run, busy, error } = useAction(wallet.refresh);

  return (
    <>
      <h1>Your coins</h1>
      <div className="split">
        <section className="panel purse"><CoinPile amount={me.credits} /><strong><Count value={me.credits} /></strong>
          {me.canTopUp && <button type="button" className="button button-main button-big" disabled={busy} onClick={() => run('claim_top_up')}>Get 100 free coins</button>}
          {error && <p className="error" role="alert">{error}</p>}
          {replay && <Replay replay={replay} />}</section>
        <section className="panel"><h2>How do I get coins?</h2><ul className="facts"><li><strong>Win</strong>The winner of a game gets all its coins.</li><li><strong>Run out</strong>With fewer than 100 coins you can get 100 free ones here, once a day.</li><li><strong>No money</strong>Coins are only for fun. You cannot buy or sell them.</li></ul></section>
      </div>
      <section><h2>What happened to your coins</h2><Load from={wallet}>{(entries) => <History entries={entries} />}</Load></section>
    </>
  );
}
