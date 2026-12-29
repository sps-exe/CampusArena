// What a player's action did, why, and what would go wrong without that rule. The numbers in it are read from
// the database before and after the action. "story" is the page where the missing rule can be tried.
import { coins, sideName } from './format.js';

const HELD = {
  why: 'Your coins wait in the middle, so you cannot spend them twice.',
  without: 'You could promise the same coins in ten games, lose them all and pay for one.',
  story: 'agree'
};
const BACK = {
  why: 'The game did not happen, so everyone gets their own coins back.',
  without: 'The coins would stay in the middle for ever, and nobody could use them.',
  story: 'nobody'
};

function voted({ look, args }) {
  const two = look.size === look.teamSize * 2;
  if (look.status === 'completed') {
    const won = look.myTeam === look.winningTeam;
    return {
      title: `${two ? 'You both say' : 'Most of you say'} the same. ${won ? 'You won!' : `${sideName(look, look.winningTeam)} won.`}`,
      why: `${two ? 'Both answers are' : 'More than half of the answers are'} the same, so the game is over and ${look.stake ? 'the winner gets the coins' : 'the win counts'}.`,
      without: 'Someone could press “I won” again and again and be paid every time. Here a game is paid out once.', story: 'twice'
    };
  }
  if (look.status === 'cancelled') return { title: 'You agree that you did not play', ...BACK };
  const against = look.votes.some((vote) => vote.team !== look.myTeam && vote.pick !== args.pick);
  return against
    ? { title: 'You do not agree yet', why: 'Nobody gets the coins until the answers are the same. Talk about it, or everyone gets their coins back after a week.', without: 'Whoever presses first would get everything, even after losing.', story: 'both' }
    : { title: 'Your answer is saved', why: `One answer is not enough. Now the app asks ${two ? 'the other side' : 'the others'}.`, without: 'Anyone could press “I won” without playing and take the coins.', story: 'both' };
}

function reported({ look, args, me }) {
  const game = look.games.find((one) => one.round === args.round_ && one.slot === args.slot_);
  const referee = look.host.id === me;
  if (look.status === 'completed') return { title: `${look.winner.id === me ? 'You win' : `${look.winner.name} wins`} the cup!`, why: 'That was the last game. The winner of the cup gets all the coins in it.', without: 'The coins could be given out before the last game is played.' };
  if (game?.winner) return {
    title: referee ? 'You decided this game' : 'You both say the same',
    why: 'The winner moves on to the next round.',
    without: referee ? 'Two players who do not agree could stop the whole cup for everyone.' : 'One player could send themselves to the next round.'
  };
  return game?.vote1 && game?.vote2
    ? { title: 'You two do not agree', why: 'The referee was asked to decide.', without: 'Two players who do not agree could stop the whole cup for everyone.' }
    : { title: 'Your answer is saved', why: 'Now the other player must say the same.', without: 'One player could send themselves to the next round.' };
}

const EXPLAIN = {
  create_match: ({ look }) => (look.stake
    ? { title: `You started a game. ${coins(look.stake)} ${look.stake === 1 ? 'is' : 'are'} held`, ...HELD }
    : { title: 'You started a game', why: 'It is on the Play page now, where everyone can join it.', without: 'You would have to ask around until you find someone.' }),
  join_match: ({ look }) => {
    const full = look.status !== 'open';
    const title = full ? 'You are in, and everyone is here!' : 'You are in!';
    return look.stake ? { title, ...HELD } : { title, why: full ? 'Nobody else can join now, so your place is safe.' : 'Your place is kept until enough players are here.', without: 'Too many players could come for one game.' };
  },
  leave_match: ({ look, me }) => (look.host.id === me ? { title: 'You stopped this game', ...BACK } : {
    title: 'You left the game', why: 'It has not started, so you can still change your mind. Your place is free for someone else.', without: 'You would have to play or lose your coins, even when nobody has come yet.'
  }),
  vote_result: voted,
  create_tournament: ({ look }) => ({
    title: 'Your cup is open',
    why: `${look.prize ? 'The prize you added is held from now on. ' : ''}You are the referee, so you cannot play in it.`,
    without: 'A referee who plays could say “I won” in every argument.'
  }),
  join_tournament: ({ look }) => ({ title: 'You are in this cup!', ...(look.fee ? HELD : { why: 'Your place is kept. The bell tells you when it starts.', without: 'Too many players could come for one cup.' }), story: undefined }),
  leave_tournament: ({ look, me }) => (look.host.id === me ? { title: 'You stopped this cup', ...BACK, story: undefined } : {
    title: 'You left the cup', why: 'It has not started, so your place is free for someone else.', without: 'An empty place would give another player a free win.'
  }),
  start_tournament: () => ({ title: 'The cup has started!', why: 'The app draws who plays who. If the number does not fit, some go to the next round without a game.', without: 'The referee could give a friend the easy games.' }),
  report_game: reported,
  claim_top_up: () => ({ title: 'You got 100 free coins', why: 'Nobody should have to stop because the coins are gone.', without: 'If you could do it more than once a day, coins would be worth nothing.' })
};

export const explained = (name) => name in EXPLAIN;

/** The coins in the middle of a game or a cup. */
export function pot(look) {
  if (!look || !['open', 'in_progress', 'upcoming', 'live'].includes(look.status)) return 0;
  return 'stake' in look ? look.stake * look.players.length : look.prize + look.fee * look.players.length;
}

// A new answer or the end of the game makes the last explanation old. Another player who joins does not.
const stateOf = (look) => JSON.stringify([look.id, ['completed', 'cancelled'].includes(look.status) && look.status, look.votes, look.games?.map((game) => [game.vote1, game.vote2, game.winner])]);

/** null when the words need a game that could not be read. */
export function explain(name, { before, after, look, args, me }) {
  if (!look && name !== 'claim_top_up') return null;
  return { ...EXPLAIN[name]({ look, args, me }), before, after, held: look ? pot(look) : null, state: look ? stateOf(look) : 'coins' };
}

/** The explanation that fits a game as it is now: of your last action, or of how it ended. */
export function replayFor(replay, look) {
  if (replay?.state === (look ? stateOf(look) : 'coins')) return look ? { ...replay, held: pot(look) } : replay;
  return look?.myTeam && look.status === 'completed' ? voted({ look }) : null;
}
