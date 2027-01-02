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

```bash
npm install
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
- **`DEPLOYMENT_PAUSED`:** the site probably reached a limit of Vercel's free plan. Check the Usage page, then choose Resume Project in both projects.
- **A push made it worse:** run `git revert --no-edit HEAD` and push. For a merge, add `-m 1`.

## Ratty Rumble

The multiplayer mode is planned for next semester. Keep the `ratty-rumble` branch out of `main` until launch. Its README has the steps.
