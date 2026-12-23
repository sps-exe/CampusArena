export const GAMES = ['Chess', 'Table Tennis', 'Carrom', 'FIFA / EA FC', 'Valorant', 'BGMI / PUBG Mobile', 'Super Smash Bros', 'Mario Kart', 'Custom'];

export const FORMATS = [
  { value: '1v1', label: '1 v 1', players: 2 },
  { value: '2v2', label: '2 v 2', players: 4 },
  { value: '4v4', label: '4 v 4', players: 8 },
  { value: 'ffa', label: 'Free-for-all', players: null }
];

export const formatName = ({ size, teamSize }) => (size / teamSize === 2 ? `${teamSize} v ${teamSize}` : `${size}-player free-for-all`);
export const gameName = (game) => (game === 'Custom' ? 'Another game' : game);
