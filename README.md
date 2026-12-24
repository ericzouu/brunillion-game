# Brunillion

[![Bruno the bear holding a donut on the Brown University campus at dusk](preview.png)](https://www.brunillion.io)

A daily trivia game about Brown University. The rarer your answer, the more it scores.

Play it at [brunillion.io](https://www.brunillion.io).

## How to play

Each day has seven prompts, like "Name a Brown library". You get 25 seconds and one scored answer for each. If a guess isn't on the list, you can keep trying until time runs out.

Your score takes Bruno the bear down the SciLi, from the roof to the basement.

| Answer | Points |
|---|---|
| Cub | 10 |
| Scholar | 30 |
| Rare | 60 |
| Deep cut | 85 |
| One in a Brunillion | 100 |

A perfect run is 700. New prompts come out at midnight Eastern, and you get one run a day.

## How it works

The whole game is one HTML file with no framework and no build step.

- **Prompts:** these come from a separate private repo, `brunillion-bank`. `vercel.json` sends `/api/today` there, and it only returns the current day. No answers are kept in this repo.
- **Rarity:** each answer starts with a guessed tier. Once a prompt has enough answers from real players, their answers set the first four tiers. The 100 point answer is always chosen by hand.
- **Leaderboard, feedback and suggested prompts:** these are stored in a Google Sheet, through the script in `feedback-sheet.gs`.

## Files

| File | What it does |
|---|---|
| `index.html` | The game: page, styles, artwork, sound and logic |
| `rumble-art.js` | Draws the rat on the greyed-out Ratty Rumble button |
| `feedback-sheet.gs` | Google Apps Script for the leaderboard, answer counts, feedback and suggested prompts |
| `vercel.json` | Forwards `/api/today` to the question bank |
| `preview.png` | The picture shown when someone shares a link |

## Run it locally

You need Node and both repos in the same folder. There is nothing to install.

```bash
cd brunillion-bank
node dev.js
```

Then open http://localhost:4174. Runs played on localhost don't count, but the feedback form still sends to the real sheet.

Add `?test` to the address for a menu of test buttons, or `?test&day=3` to play day 3. On the live site, choosing a day needs the preview password.

## Publishing

Pushing to `main` updates the live site through Vercel.

`feedback-sheet.gs` is the exception. After changing it, paste it into the sheet's Apps Script editor and choose Deploy > Manage deployments > Edit > New version. First-time setup is explained at the top of the file.

## Ratty Rumble

This multiplayer mode is planned for next semester. It lives on the `ratty-rumble` branch, which should stay out of `main` until launch.
