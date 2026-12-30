# CampusArena

Find someone on campus to play with: chess, table tennis, carrom or a video game. Both players put in the same number of coins, and the winner gets them all. Coins are only for fun and never real money.

It began as a student group project. Shaurya Pratap Singh later rebuilt it, with every rule in the database.

**Try it: https://campusbet.vercel.app** (play Riya at carrom on the first page, or choose **Try it now**, no account needed)

![The first page: a carrom board in the middle of full stands, seen from above. You pull the striker back and play Riya for coins](docs/arena.webp)

## What you can do

- Tap a game to see who is waiting, search the open games, or start your own by answering one question at a time
- Play one against one, in teams, or with up to 8 players
- Always see the next step: wait, play, or say who won
- After every action, see what it did to the coins, why, and what would go wrong without that rule
- Send messages to agree on a place
- Join or run a cup for 4, 8 or 16 players. Your own cups are listed first, and cup wins show on Winners
- See who is here now, what just happened, who wins most, and where every coin went

![A game after joining: the board, the next step, and a scoreboard that explains the coins](docs/game.webp)

## How it works

The React app never reads or changes a table. It can only call a short list of Postgres functions, and those functions hold every rule: who may join, what a game costs, when a result counts. A player who edits the page or calls the API directly still cannot get free coins or decide a disputed game.

```
React page  ->  Supabase API  ->  Postgres functions  ->  tables
```

The demo runs the same SQL files in [PGlite](https://pglite.dev), a Postgres that runs inside the browser, with made-up players who answer on their own. The tests use it too. The page "What happens to the coins?" goes further: it takes one rule out of that database and plays the same steps again, so you can watch what breaks.

The full story, with likely interview questions, is in [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

| Folder in `client/` | Contents |
| --- | --- |
| `supabase/migrations` | Tables and all game rules |
| `src/pages`, `src/components` | The screens. `Surface.jsx` draws the boards and pitches |
| `src/arena` | The carrom game on the first page: physics and drawing |
| `src/lib` | Login, calls to the database, formatting, the explanations |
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

For real accounts, create a [Supabase](https://supabase.com) project, run the files in `supabase/migrations` in order (`0001` to `0005`; on an older installation run the new ones before you publish the new app), and copy `.env.example` to `.env.local` with your project's address and publishable key.

## Limits

- Sign-up accepts addresses ending in .edu, .edu.in, .ac.in and similar. It does not prove that someone still studies there.
- Pages refresh every few seconds instead of instantly.
- A winner can be named from ten minutes before the game time. If one side still says nothing two days after the game time, the other side's answer counts. If they never agree, the coins go back after a week.
- The app cannot tell friends from strangers. In a game for three or more without teams, two friends can agree on a result against the third. In a team, one player's answer speaks for the team. Two players can have the same name.
- In a cup the person who started it is the referee and can decide any game, for example when a player does not show up. So join cups of a referee you trust.

## Who made it

Owned and maintained by [Shaurya Pratap Singh](https://github.com/sps-exe), who rebuilt it in December 2026.

The first version (April and May 2026) was a team project by Shaurya Pratap Singh, Aujasya Rajput, Aryan Singh Damara and [kshlgrg](https://github.com/kshlgrg). Shaurya built its match lobbies, tournaments and wallet, and moved it onto a real database.
