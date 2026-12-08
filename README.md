# The Sliotar Index

Live at **https://musgravedara-meta.github.io/gaa-hurling-rankings/**

Power rankings for inter-county hurling, calculated with an Elo rating system from every Liam MacCarthy, Joe McDonagh Cup and National Hurling League (Divisions 1 and 2) result since 2022.

## Folders

| Folder | What's in it |
|---|---|
| `site/` | The website itself. This is the only folder that gets published. |
| `site/data/` | `results.csv` (every match) and `counties.json` (county colours). Edit these to update content. |
| `docs/` | How the maths works, where the data comes from, decisions made, and ideas for later. |
| `tools/` | Helpers for previewing the site and checking the data. |

## Updating the rankings after a game

1. Add a line to `site/data/results.csv`:
   ```
   2027-04-18,Munster SHC,Round 1,Cork,Limerick,1-22,0-24,Páirc Uí Chaoimh,false,
   ```
   Columns: date, competition, round, home, away, home score, away score, venue, neutral (true/false), notes.
2. Check it:
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\validate-results.ps1
   ```
3. Preview it:
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\serve.ps1
   ```
   then open http://localhost:8765 (Ctrl+C stops the server).
4. Commit and push to GitHub. The site republishes itself within a couple of minutes (check the repository's Actions tab for a green tick).

Or just ask Claude: "add this weekend's results". The rules it follows are in `CLAUDE.md`.

## Documents

- [docs/methodology.md](docs/methodology.md): the full maths with worked examples, for justifying any rating
- [docs/data-sources.md](docs/data-sources.md): where each season's results came from, and rows to double-check
- [docs/decisions.md](docs/decisions.md): why the system works the way it does
- [docs/roadmap.md](docs/roadmap.md): features planned for later

An unofficial project, not affiliated with the GAA.
