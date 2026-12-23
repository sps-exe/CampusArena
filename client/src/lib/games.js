export const GAMES = ['Chess', 'Table Tennis', 'Carrom', 'FIFA / EA FC', 'Valorant', 'BGMI / PUBG Mobile', 'Super Smash Bros', 'Mario Kart', 'Custom'];

const SHORT = { 'FIFA / EA FC': 'FIFA', 'BGMI / PUBG Mobile': 'BGMI', 'Super Smash Bros': 'Smash Bros', 'Custom': 'Something else' };
export const gameName = (game) => SHORT[game] ?? game;

export const FORMATS = [
  { value: '1v1', label: '2 players', hint: 'One against one', size: 2, teamSize: 1 },
  { value: '2v2', label: '2 teams of 2', hint: 'Four players', size: 4, teamSize: 2 },
  { value: '4v4', label: '2 teams of 4', hint: 'Eight players', size: 8, teamSize: 4 },
  { value: 'ffa', label: 'More players, no teams', hint: 'Three to eight players, one winner', size: 4, teamSize: 1 }
];
