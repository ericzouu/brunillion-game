# Brunillion

[![Bruno the bear holding a donut on the Brown University campus at dusk](preview.png)](https://www.brunillion.io)

A daily trivia game about Brown University. The rarer your answer, the more it scores.

Play it at [brunillion.io](https://www.brunillion.io).

## How to play

Each day has seven prompts, like "Name a Brown library". You get 25 seconds and one scored answer for each. If a guess isn't on the list, you can keep trying until time runs out.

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

The game is plain HTML, CSS and JavaScript modules, with no framework. For the live site, `build.js` puts each page's styles, scripts and small pictures inside it, so it opens with a handful of requests. Nothing has to be built while you work on it.

- **Prompts:** these come from a separate private repo, `brunillion-bank`. `vercel.json` sends `/api/today` there, and it only returns the current day. No answers are kept in this repo.
- **Rarity:** each answer starts with a guessed tier. Once a prompt has enough answers from real players, their answers set the first four tiers. The 100 point answer is always chosen by hand.
- **Leaderboard, feedback and suggested prompts:** these are stored in a Google Sheet, through the script in `feedback-sheet.gs`.
- **Today's numbers:** the sheet takes a few seconds to answer, so the question bank's server keeps a recent copy of its numbers at `/api/stats`. The page asks the sheet itself when that doesn't work, and once after the player's run is saved, to get exact numbers.

## How the code is organized

`index.html` has the markup, and a short script that asks for the day's prompts and numbers right away. `src/main.js` starts the game.

| Folder         | What's in it                                                                |
| -------------- | --------------------------------------------------------------------------- |
| `src/app`      | Connects everything else, and decides what happens when                     |
| `src/core`     | The rules: a run, checking answers, rarity, scores and dates                |
| `src/services` | The day's prompts, the Google Sheet, and what's saved in the browser        |
| `src/ui`       | One file for each part of the page                                          |
| `src/scene`    | What's drawn behind the page: the campus, the SciLi, the elevator and Bruno |
| `src/sound`    | The sounds, made with the Web Audio API                                     |
| `src/art`      | Pixel art that both the scene and the page use                              |
| `src/lib`      | Small helpers                                                               |
| `styles`       | One stylesheet for each part of the page, plus the shared ones              |
| `fonts`        | The game's font, VT323, and its license                                     |
| `tests`        | Tests for the rules, services, sound, frame loop, build and sheet's script  |

Imports only go one way:

```
main > app > ui, scene, sound, services > core, art > lib
```

- The files in `ui`, `scene`, `sound` and `services` don't know about each other. `app` passes things between them.
- `core` doesn't touch the page or the network. `core/game.js` tells whoever is listening what just happened, and `app` decides how to show it.
- Any file can use `src/config.js`, the settings, and `src/environment.js`, which has facts about the visit, like whether it's a test.
- Each part of the page has one name. For example, the `#prompt-card` element belongs to `src/ui/prompt-card.js` and `styles/prompt-card.css`.

### Where to change things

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
npm run dev
```

Then open http://localhost:4174. Runs played on localhost don't count, but feedback and suggested prompts still go to the real sheet.

Add `?test` to the address for a menu of test buttons, or `?test&day=3` to play day 3. Test runs aren't sent, and they're saved apart from your own run of the day. On the live site, choosing a day needs the preview password.

To run the tests, which also build the site:

```bash
npm install
npm test
```

`npm run build` only builds it. The finished site is in `dist`, and `node ../brunillion-bank/dev.js dist` opens it.

The code is formatted with [Prettier](https://prettier.io), using the settings in `.prettierrc`.

## Publishing

Pushing to `main` updates the live site through Vercel. It runs the tests and builds the site first, and if something fails the old version stays up. Only what's in `dist` can be reached, so a new kind of file has to be listed at the top of `build.js`.

`feedback-sheet.gs` is the exception: pushing doesn't update it. After changing it, paste it into the sheet's Apps Script editor and deploy it there. The top of the file says how, and what to do the first time. If you've changed something in that editor yourself, like a blocked word, change it in this repo too, or pasting takes it away.

The sheet's address is in `src/config.js`, and in `api/stats.js` of `brunillion-bank`. If it changes, change both.

Browsers keep the files in `fonts` for a year, and the icons for a month. If you change a font, give its file a new name.

## If something is wrong

- **"Couldn't load. Try again":** `brunillion-bank` doesn't answer. Look at its newest deployment on Vercel, and at its log.
- **No leaderboard:** the Google Sheet doesn't answer. The log of `brunillion-bank` says why, but Vercel only keeps the last hour.
- **A page with `DEPLOYMENT_PAUSED`:** Vercel paused the site, most likely because of a limit of the free plan. The Usage page says which one. It doesn't start again by itself: open both projects there and choose Resume Project.
- **Something you pushed made it worse:** run `git revert --no-edit HEAD` and push. If that was a merge, add `-m 1`. Vercel's Instant Rollback is faster, but after it nothing you push goes live until you undo it.

## Ratty Rumble

This multiplayer mode is planned for next semester. It lives on the `ratty-rumble` branch, which should stay out of `main` until launch.

Merging the branch deletes `rumble-art.js`, because `main` no longer has that file. Ratty Rumble needs it, so put it back afterwards.
