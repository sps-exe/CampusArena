# CampusArena

A place for college students to find someone to play: chess, table tennis, carrom or a video game. Everyone in a match stakes the same number of campus credits, and the winner takes the pot. Credits are only points and never real money.

**Try it: https://campusarena-nine.vercel.app** (choose **Try the demo**, no account needed)

![Open matches, each drawn as the board or pitch it is played on, with the players standing on it](docs/matches.webp)

## What you can do

- Host or join a match: 1 v 1, 2 v 2, 4 v 4, or a free-for-all for 3 to 8 players
- Agree on the details in a private match chat
- Enter the result. The pot is paid when the sides agree on who won
- Run a knockout tournament for 4, 8 or 16 players, with a random bracket and a prize
- Compare players by game, period and college, and see where every credit went

## How it works

The React app never reads or changes a table. It can only call a short list of Postgres functions, and those functions hold every rule: who may join, what a stake costs, when a result counts. A player who edits the page or calls the API directly still cannot change a balance or decide a disputed match.

```
React page  ->  Supabase API  ->  Postgres functions  ->  tables
```

The demo runs the same SQL files in [PGlite](https://pglite.dev), a Postgres that runs inside the browser, with made-up players who answer on their own. The tests use it too.

| Folder in `client/` | Contents |
| --- | --- |
| `supabase/migrations` | Tables and all game rules |
| `src/pages`, `src/components` | The screens. `Surface.jsx` draws the boards and pitches |
| `src/lib` | Login, calls to the database, formatting |
| `src/demo` | The in-browser database and its made-up players |
| `tests` | Rules tested with several players at once |

Built with React, Vite, Zustand, Supabase and PGlite.

## Run it yourself

Needs [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/sps-exe/CampusArena.git
cd CampusArena/client
npm install
npm run dev
```

The demo works right away. `npm test` checks the rules.

For real accounts, create a [Supabase](https://supabase.com) project, run the files in `supabase/migrations` in order, and copy `.env.example` to `.env.local` with your project's address and publishable key.

## Limits

- Sign-up accepts addresses ending in .edu, .edu.in, .ac.in and similar. It does not prove that someone still studies there.
- Pages refresh every few seconds instead of instantly.
- If one side stays silent for two days, the other side's answer counts. If they never agree, the stakes are returned after a week.
- In a tournament the host can decide a game, for example when a player does not show up.

## Team

Shaurya Pratap Singh, Aujasya Rajput, Aryan Singh Damara and [kshlgrg](https://github.com/kshlgrg). Shaurya built the match lobbies, tournaments and wallet, and moved the app onto a real database.
