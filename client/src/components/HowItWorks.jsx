import Board from './Board';

const RIYA = { id: 'riya', name: 'Riya Menon', team: 1 };
const YOU = { id: 'you', name: 'You', team: 2 };
const duel = { game: 'Carrom', size: 2, teamSize: 1, stake: 50, meId: 'you' };

export default function HowItWorks() {
  return (
    <ol className="how">
      <li><Board {...duel} players={[RIYA]} /><h3>1. Join a game</h3><p>You and the other player each put in the same number of coins.</p></li>
      <li><Board {...duel} players={[RIYA, YOU]} /><h3>2. Meet and play</h3><p>Send each other messages to agree on the place.</p></li>
      <li><Board {...duel} players={[RIYA, YOU]} winningTeam={2} /><h3>3. Say who won</h3><p>When you both say the same, the winner gets all the coins.</p></li>
    </ol>
  );
}
