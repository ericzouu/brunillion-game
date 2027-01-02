# Brunillion

[![Bruno the bear holding a donut on the Brown University campus at dusk](preview.png)](https://www.brunillion.io)

A daily trivia game about Brown University. The rarer your answer, the more it scores.

Play it at [brunillion.io](https://www.brunillion.io).

## How to play

Each day has seven prompts, like "Name a Brown library". You get 25 seconds and one scored answer for each. If a guess isn't on the list, keep trying until time runs out.

Your score takes Bruno the bear down the SciLi, from the roof to the basement.

| Answer              | Points |
| ------------------- | ------ |
| Cub                 | 10     |
| Scholar             | 30     |
| Rare                | 60     |
| Deep cut            | 85     |
| One in a Brunillion | 100    |

A perfect run is 700. New prompts come out at midnight Eastern, and you get one run a day.

## How it works

The game is plain HTML, CSS and JavaScript, with no framework. `build.js` packs each page into one file for the live site.

- **Prompts** come from a private repo, `brunillion-bank`, which only sends the current day. This repo has no answers.
- **Rarity** starts as a guess. Once enough people have played a prompt, their answers set the first four tiers. The 100 point answer is always chosen by hand.
- **Scores, feedback and suggested prompts** are kept in a Google Sheet by the script in `feedback-sheet.gs`. `brunillion-bank` keeps a recent copy of the numbers, so they load fast.

## Code

| Folder         | What's in it                                                 |
| -------------- | ------------------------------------------------------------ |
| `src/app`      | Connects everything else, and decides what happens when      |
| `src/core`     | The rules: a run, checking answers, rarity, scores and dates |
| `src/services` | The prompts, the Google Sheet, and what the browser saves    |
| `src/ui`       | One file for each part of the page                           |
| `src/scene`    | The campus, the SciLi, the elevator and Bruno                |
| `src/sound`    | The sounds                                                   |
| `src/art`      | Pixel art that the scene and the page share                  |
| `src/lib`      | Small helpers                                                |
| `src/rumble`   | Ratty Rumble, a page of its own                              |
| `styles`       | One stylesheet for each part of the page                     |
| `tests`        | The tests                                                    |

Imports only go one way:

```
main > app > ui, scene, sound, services > core, art > lib
```

| To change                                | Look in                          |
| ---------------------------------------- | -------------------------------- |
| The timer, points, tiers or floor names  | `src/config.js`                  |
| Which typos and nicknames are accepted   | `src/core/answers.js`            |
| When real answers replace a guessed tier | `src/core/rarity.js`             |
| The ranks on the results page            | `src/core/scores.js`             |
| What happens during a prompt             | `src/app/run-presenter.js`       |
| The furniture on a floor                 | `src/scene/scili/floor-plans.js` |
| The colors of the page                   | `styles/base.css`                |

## Run it locally

You need Node 22 or later, and `brunillion-bank` in the same folder as this repo.

Run `npm install` in both repos once.

```bash
npm run dev
```

Then open http://localhost:4174. Runs there don't count, but feedback and suggested prompts still go to the real sheet.

Add `?test` for a menu of test buttons, or `?test&day=3` to play day 3. Test runs aren't sent. On the live site, choosing a day needs the preview password.

Run the tests with `npm test`. Format the code with [Prettier](https://prettier.io).

## Publishing

Push to `main`. Vercel runs the tests, builds the site and updates it. If something fails, the old version stays up.

- **The Sheet's script** isn't updated by a push. Paste `feedback-sheet.gs` into the Sheet's Apps Script editor and deploy it there. The top of the file says how.
- **The Sheet's address** is in `src/config.js`, and in `api/stats.js` of `brunillion-bank`. Change both.
- **New kinds of files** have to be listed at the top of `build.js`.
- **A changed font** needs a new file name, because browsers keep fonts for a year.

## If something is wrong

- **"Couldn't load. Try again":** `brunillion-bank` doesn't answer. Check its newest deployment and its log on Vercel.
- **No leaderboard:** the Google Sheet doesn't answer. The log of `brunillion-bank` says why, but only goes back an hour.
- **Ratty Rumble can't be reached:** its server is in `brunillion-bank`, and its database is at Upstash. The log of `brunillion-bank` says what's wrong.
- **`DEPLOYMENT_PAUSED`:** the site probably reached a limit of Vercel's free plan. Check the Usage page, then choose Resume Project in both projects.
- **A push made it worse:** run `git revert --no-edit HEAD` and push. For a merge, add `-m 1`.

## Ratty Rumble

The multiplayer mode, at `/rumble`. Up to ten players are donuts on a table with a giant rat. On your turn, name an answer before his mouth is wide open. Two bites and you're out. The last donut wins.

The server in `brunillion-bank` has the rules, questions and answers, and keeps the time. The page talks to it over a WebSocket. The daily game uses nothing of Ratty Rumble, and a test makes sure of that.

| To change                                    | Look in                                                 |
| -------------------------------------------- | ------------------------------------------------------- |
| The kinds of donuts, or the server's address | `src/rumble/config.js`                                  |
| What the page says                           | `src/rumble/wording.js`, `src/rumble/ui`, `rumble.html` |
| The sounds                                   | `src/rumble/sounds.js`                                  |
| Where the table and the answers go           | `src/rumble/layout.js`                                  |
| The rules and the questions                  | `rumble` in `brunillion-bank`                           |

On your computer, open http://localhost:4174/rumble. Every tab is another player.

### Launching it

Follow the steps in the README of `brunillion-bank`, on its `ratty-rumble` branch. The server goes first. The last step is here:

```bash
git checkout main
git pull
git merge origin/ratty-rumble
git push
```

After the launch, this section can go.
