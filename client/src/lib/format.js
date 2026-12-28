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

export const coins = (amount) => `${amount.toLocaleString()} ${Math.abs(amount) === 1 ? 'coin' : 'coins'}`;
// A very long first name is cut, so that it cannot push a heading over half the screen.
export const firstName = (player) => player.name.split(' ')[0].replace(/^(.{13}).{2,}$/u, '$1…');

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

export const sideOf = (match, team) => match.players.filter((player) => player.team === team);

/** "Riya", or "Riya and Dev" for a team */
export const sideName = (match, team) => sideOf(match, team).map((player) => shortName(player, match.players)).join(' and ');

export const hasStarted = (match) => Date.parse(match.startsAt) <= Date.now();

/** The database takes a winner from ten minutes before the start. */
export const canSayWhoWon = (match) => Date.parse(match.startsAt) - 600_000 <= Date.now();

/** "in 20 hours", "in 5 minutes", or "" once the time is here. */
export function until(value) {
  const minutes = Math.round((Date.parse(value) - Date.now()) / 60_000);
  if (minutes < 1) return '';
  const [amount, unit] = minutes < 90 ? [minutes, 'minute'] : minutes < 36 * 60 ? [Math.round(minutes / 60), 'hour'] : [Math.round(minutes / 1440), 'day'];
  return new Intl.RelativeTimeFormat('en').format(amount, unit);
}

/** Does any of these texts contain every word that was typed? */
export function matches(typed, ...texts) {
  const all = texts.join(' ').toLowerCase();
  return typed.toLowerCase().split(/\s+/).every((word) => all.includes(word));
}

export const winRate = (won, played) => (played ? `${Math.round((won / played) * 100)}%` : '0%');
