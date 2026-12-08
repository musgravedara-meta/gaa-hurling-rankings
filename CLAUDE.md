# The Sliotar Index

Site name: **The Sliotar Index**. Live at https://musgravedara-meta.github.io/gaa-hurling-rankings/ (GitHub repository musgravedara-meta/gaa-hurling-rankings). No custom domain yet.

A static website ranking inter-county hurling teams with an Elo rating system. Ratings are recalculated in the browser from a results file each time the page loads. There's no backend, build step or database.

## Layout

- `site/`: everything that gets published. Only this folder goes online.
  - `index.html`: page structure only
  - `css/style.css`: all styling (design notes at the top)
  - `js/elo.js`: the Elo engine; all tunable settings are in `DEFAULTS`
  - `js/app.js`: page behaviour (table, chart, predictor, results list)
  - `data/results.csv`: every match, one per row; the single source of truth
  - `data/counties.json`: county display colours
- `docs/`: methodology (the maths), data sources, decisions log, roadmap
- `tools/`: PowerShell helpers (`serve.ps1` local preview, `validate-results.ps1` data checks)
- `.claude/launch.json`: preview server config ("site", port 8765)
- `.github/workflows/publish.yml`: publishes `site/` to GitHub Pages on every push to `main`, after the data checker passes

## Environment

Windows, PowerShell 5.1. Node and Python are **not** installed, so don't write tools that need them; use PowerShell or plain browser JavaScript. Git is installed; the GitHub CLI (`gh`) is not.

## Publishing

Pushing to `main` publishes the live site. Commit in small, clearly described steps (one change per commit), and never push without the user's go-ahead. A push with data errors is blocked by the workflow, but always run the validator locally first.

## Commands

- Preview: start the "site" server from `.claude/launch.json`, or run `powershell -ExecutionPolicy Bypass -File tools\serve.ps1` and open http://localhost:8765
- Check data: `powershell -ExecutionPolicy Bypass -File tools\validate-results.ps1` (must report 0 errors)

## Rules for results data

- Never guess or reconstruct a score, date or venue. Take results from a source's verbatim match report. If something is unclear, leave the row out or flag it in `notes`, and tell the user.
- Scores are goals-points (`1-22`). Dates are `YYYY-MM-DD`. `neutral` is `true` only for Croke Park or a ground belonging to neither team.
- Penalty shoot-outs: record the level score and say who won on penalties in `notes` (Elo treats it as a draw).
- Competition names must be one of: `Munster SHC`, `Leinster SHC`, `All-Ireland SHC`, `Joe McDonagh Cup`, `NHL Div 1A`, `NHL Div 1B`, `NHL Div 1 KO`, `NHL Div 2A`. New ones also need a game weight in `elo.js` and an entry in the validator.
- County names must match `counties.json` exactly. Add new counties there, with colours, too.
- Record where new data came from in `docs/data-sources.md`.

## Rules for the rating system

- Any change to `DEFAULTS` or to the formulas in `elo.js` must also update `docs/methodology.md` (including the worked examples, recalculated from the engine) and add a dated entry to `docs/decisions.md` saying what changed and why.
- Keep the maths standard Elo: no points created from nothing (no flat title bonuses). Goals count only as their 3 points in the margin.
- After any engine change, check in the preview that the console shows no errors, and compare the top of the table before and after.

## Style

- The user isn't a developer: explain changes in plain language and keep tools simple.
- Values loaded from data files are always escaped before going into HTML (`esc()` in app.js).
- The page must work on a phone (375px wide) with no sideways scrolling.
