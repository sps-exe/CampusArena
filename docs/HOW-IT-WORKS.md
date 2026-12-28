# How CampusArena works

Plain words first, then the details, then questions someone may ask in an interview.

## The problem

You are at college, you have a free hour and you want to play. Three things get in the way:

1. You do not know who else wants to play.
2. "The loser pays" only works when the loser really pays.
3. When both players say "I won", nobody can decide.

CampusArena solves them in that order: a list of open games, coins that are put in the middle before the game, and a result that only counts when both sides say the same.

## One game from start to finish

| Step | What you see | What the database does |
| --- | --- | --- |
| Start | You answer one question at a time | `create_match` saves the game and takes your coins |
| Join | "You are in!" | `join_match` locks the game, checks that a place is free, takes the coins |
| Play | A chat to agree on the place | `send_message` checks that you are one of the players |
| Say who won | "I won" or "Arjun won", from the game time on | `vote_result` saves one answer for each side. It takes no winner more than ten minutes before the start |
| Same answer | The coins fly to the winner | `finish_match` pays once and closes the game |
| Different answers | "You do not agree yet" | Nothing is paid. After a week everyone gets the coins back |

After each step a dark scoreboard says how many coins you have, how many are in the middle, why, and what would happen without that rule. The numbers are read from the database before and after the action. The texts are in `client/src/lib/why.js`.

## The four parts

**1. The page (React).** Draws the screens. It holds no rules. `src/lib/api.js` is the only file that talks to a server.

**2. The rules (Postgres functions).** They are in `client/supabase/migrations`. The browser is not allowed to read or change any table. It can only call the functions on a short list. So someone who changes the page, or sends their own requests, meets the same rules as everyone else.

**3. The practice mode (PGlite).** PGlite is a real Postgres that runs inside a browser tab. "Try it now" starts one, loads the same SQL files as the live site, and adds eight made-up players. Every few seconds they do the next sensible thing: join your game, answer you, play their cup games. Nothing is sent anywhere.

**4. The page that breaks the rules on purpose.** "What happens to the coins?" plays a story step by step in a PGlite database. Then it takes the text of one database function, removes one rule from it, and plays the same steps again. That is how "100 coins came from nowhere" is a real result and not a drawing. The code is in `client/src/demo/stories.js`.

## How the coins stay right

- `move_credits` is the only function that changes a balance. It writes a line in `credit_entries` every time, so the sum of your lines is always your balance.
- The table itself refuses a balance below zero.
- `join_match` and `vote_result` lock the game with `for update`. When two people press Join at the same moment, one waits, and then finds the game full.
- Everything in one function call happens completely or not at all. If the coins cannot be taken, you are not in the game either.

## When somebody does not answer

`close_overdue` runs whenever someone opens a list, a game, a cup, their coins or just keeps the app open. Nobody joined for a day: closed, coins back, and nobody can join it any more. One side silent two days after the game time: the other answer counts. No agreement for a week: closed, coins back. There is no extra server that has to wake up for this.

Before the start nobody can name a winner. Without that rule, a player could say "I won" a week early and be paid because the other one was still waiting for the day. Calling a game off works at any time.

## Cups

The host is the referee and cannot play. `start_tournament` mixes the players and makes the whole tree at once. With 5 players in a tree of 8, three go to the next round without a game. A game counts when both players name the same winner. Otherwise the referee decides.

## The carrom game on the first page

`src/arena/carrom.js` is about 120 lines of physics, with no drawing in it, so it can be tested without a browser.

- 120 times a second it moves every coin a little, slows it down, and checks walls, pockets and hits.
- When two pieces touch, it splits their speed along the line between their middles. The striker is heavier, so it pushes more.
- Riya aims at a coin, with a small error so that she can be beaten. `chooseShot` can also try several shots on a copy of the game and take the best.

`src/arena/view.js` draws it. The stands are painted once and kept as a picture. Each spectator is a small picture too, so a full stand costs little. It stops drawing when you scroll away.

## The colours

Green is the floor of the hall. Orange and blue are opposites on the colour wheel, so the two sides of a game are never mixed up. Gold belongs to neither side and always means coins. Each part of the app has its own floor: green to play, blue for cups, gold for winners, orange for coins.

## Questions someone may ask

**Why are the rules in the database and not in the page?**
Anyone can change what runs in their own browser. In the first version the page did the sums and wrote the balance, so a player could write any balance. Now the page can only ask, and the database decides.

**Why no separate server?**
The rules need the data and a lock on it. Inside Postgres both are there already. A server in between would be one more thing to run and to pay for.

**What does `security definer` do?**
The function runs with the rights of its owner, not of the caller. The caller has no rights on the tables at all. The function checks who is calling with `auth.uid()` before it does anything. `search_path` is empty, so nobody can slip in another table with the same name.

**Two people press Join at once. What happens?**
The first one locks the row of the game. The second waits, then reads the new state and gets "Someone was faster". There is one coin payment, not two.

**What if someone lies about the result?**
Then the answers differ and nobody is paid. A lie only works on someone who stays silent for two days, and the bell warns that player. What the app cannot know is who really won.

**Can friends cheat together?**
Yes. Someone could lose on purpose to give coins to a friend, a referee can favour a friend, and in a game without teams two can agree against a third. That is one reason why coins are worth nothing and can never be real money.

**Why does the page ask every few seconds and not use live updates?**
It is simple and it recovers on its own after bad internet. With many players at once, live updates (Supabase Realtime) would save a lot of requests. That is the first thing to change for a bigger campus.

**How do you test it?**
`npm test` starts Postgres in memory and plays games with several players: joins, lies, silence, early answers, expired games, invisible names, cups with an uneven number, someone who tries to read tables. It also checks every story with and without its rule, every explanation, and that a carrom game always ends.

**What was the hardest part?**
Deciding what happens when people do nothing. Winning is easy to write. Silence, half-full games and players who disagree need a rule each, or coins get stuck.

**What is missing?**
Sign-up checks how a college address looks, not that someone still studies there. There is no way to report a player. Balances are safe, but the app cannot see a real game being played.

## Who made what

The first version (April and May 2026) was a team project by Shaurya Pratap Singh, Aujasya Rajput, Aryan Singh Damara and kshlgrg. Shaurya rebuilt it in December 2026.
