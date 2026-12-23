const DAY = 86_400_000;
const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const date = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const midnight = (value) => new Date(value).setHours(0, 0, 0, 0);

/** "Today, 6:00 pm", "Tomorrow, 6:00 pm" or "Sat, 26 Dec, 6:00 pm" */
export function when(value) {
  const days = Math.round((midnight(value) - midnight(Date.now())) / DAY);
  const day = { '-1': 'Yesterday', 0: 'Today', 1: 'Tomorrow' }[days] ?? date.format(new Date(value));
  return `${day}, ${time.format(new Date(value))}`;
}

export const credits = (amount) => `${amount.toLocaleString()} ${Math.abs(amount) === 1 ? 'credit' : 'credits'}`;
export const firstName = (player) => player.name.split(' ')[0];

export function initials(name) {
  const words = name.trim().split(/\s+/);
  return ([...words[0]][0] + (words.length > 1 ? [...words.at(-1)][0] : '')).toUpperCase();
}

/** A date for <input type="datetime-local">, in the player's own time zone. */
export function inputDate(value) {
  const local = new Date(value - new Date(value).getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

/** The first name, or as much more as it takes to tell two players apart. */
export function shortName(player, players) {
  const same = (pick) => players.filter((other) => pick(other) === pick(player)).length > 1;
  if (!same(firstName)) return firstName(player);
  return same((other) => other.name) ? `${player.name} (side ${player.team})` : player.name;
}

/** Names of the sides of a match: "Riya and Dev", or "Side 2" while it is empty. */
export function sideName(match, team) {
  const names = match.players.filter((player) => player.team === team).map((player) => shortName(player, match.players));
  return names.length ? names.join(' and ') : `Side ${team}`;
}
