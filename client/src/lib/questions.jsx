import Surface from '../components/Surface';
import { GAMES, gameName } from './games';
import { coins, inputDate } from './format';

export const NAME = '\\s*\\S(.*\\S){2,}\\s*';
export const NAME_HINT = 'Write at least 3 letters';

export const gameQuestion = (set) => ({
  title: 'What do you want to play?',
  options: GAMES.map((game) => ({ label: gameName(game), value: game, picture: <Surface game={game} /> })),
  pick: (game) => set({ game })
});

/** Common amounts first, then a second question for anyone who wants another number. */
export function coinQuestion({ title, hint, most, value, asked, set, name, flag, free = 'Free, just for fun' }) {
  const amounts = [0, 10, 50, 100].filter((n) => n <= most);
  return [
    { title, hint, options: [...amounts.map((n) => ({ label: n ? coins(n) : free, value: n })), ...(most > 0 ? [{ label: 'Another number', value: -1 }] : [])],
      pick: (n) => set(n < 0 ? { [flag]: true } : { [name]: n, [flag]: false }) },
    ...(asked ? [{ title: 'What number?', hint: `From 0 to ${most.toLocaleString()}.`, input: <input key={name} type="number" inputMode="numeric" aria-label="Number of coins" min="0" max={most} step="1" required value={value} onChange={(e) => set({ [name]: e.target.value === '' ? '' : e.target.valueAsNumber })} /> }] : [])
  ];
}

const at = (days, hour) => { const date = new Date(); date.setDate(date.getDate() + days); return date.setHours(hour, 0, 0, 0); };

export function timeQuestion({ value, asked, set }) {
  const now = Date.now();
  const options = [
    { label: 'Now', hint: 'As soon as someone joins', value: now + 10 * 60_000 },
    { label: 'In one hour', value: now + 3_600_000 },
    ...(at(0, 18) > now + 3_600_000 ? [{ label: 'Today at 6', value: at(0, 18) }] : []),
    { label: 'Tomorrow at 6', value: at(1, 18) },
    { label: 'Another time', value: null }
  ];
  return [
    { title: 'When do you play?', options, pick: (starts) => set(starts ? { starts, askTime: false } : { askTime: true, starts: at(1, 18) }) },
    ...(asked ? [{ title: 'Which day and time?', input: <input key="starts" type="datetime-local" aria-label="Day and time" required min={inputDate(now)} max={inputDate(now + 59 * 86_400_000)} value={inputDate(value)} onChange={(e) => e.target.value && set({ starts: new Date(e.target.value).getTime() })} /> }] : [])
  ];
}
