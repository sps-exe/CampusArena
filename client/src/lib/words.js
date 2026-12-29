// The database keeps a few words that the screens do not use, such as "host" for the referee of a cup.
// Changing them there needs a migration, so they are put into plain words here.
const ERRORS = {
  'Top-ups are for players with fewer than 100 coins, counting those in open games': 'Free coins are for players with fewer than 100 coins, counting the ones held for games.',
  'You can top up once a day': 'You already got free coins today. Come back tomorrow.',
  'Choose a format, with 3 to 8 players for free-for-all': 'Choose how many players, from 3 to 8.',
  'You already have 5 open games. Fill or cancel one first': 'You already have 5 games that wait for players. Stop one of them first.',
  'This game is no longer open': 'Someone was faster, or the game was stopped. You can join another one.',
  'That side is full': 'Someone was faster. This side is full now.',
  'You can only leave before the game is full': 'Everyone is here, so you cannot leave any more. If you do not play, say “We did not play”.',
  'This game is not being played': 'This game is already over. Nothing changed.',
  'The entry fee must be between 0 and 500': 'The number of coins to join must be between 0 and 500',
  'Sign-up is closed': 'Nobody can join this cup any more.',
  'The host settles disputes, so the host cannot play': 'You are the referee of this cup, so you cannot play in it.',
  'You are already signed up': 'You are already in this cup',
  'You are not signed up': 'You are not in this cup',
  'At least 2 players must sign up first': 'At least 2 players must join first',
  'Only the host can start the cup': 'Only the referee can start the cup',
  'Only the two players or the host can enter this result': 'Only the two players or the referee can say who won'
};
export const plainError = (text) => ERRORS[text] ?? text;

// Names and titles are written by players, so only the words around the quotes may change.
const NEWS = [
  [/^(".*") was called off: the host cancelled it$/s, (title, cup) => `${title} was called off: ${cup ? 'the referee' : 'the player who started it'} stopped it`],
  [/^(".*") was called off: one side asked to stop and nobody objected$/s, (title) => `${title} was called off: one side said you did not play, and nobody answered for two days`],
  [/^(".*") is full\. Agree on the details in the game chat$/s, (title) => `Everyone is here for ${title}. Write to each other to agree on the place`],
  [/^A result was entered (?:for|in) (".*")\. Do you agree\?$/s, (title) => `Someone said who won ${title}. Do you agree?`],
  [/^(".*") has a champion$/s, (title) => `${title} has a winner`],
  [/^([^"]*) signed up for (".*")$/s, (name, cup, title) => `${name} joined ${title}`]
];

export function plainNews({ message, path }) {
  for (const [pattern, say] of NEWS) {
    const found = message.match(pattern);
    if (found) return say(found[1], path.startsWith('/tournaments/'), found[2]);
  }
  return message;
}
