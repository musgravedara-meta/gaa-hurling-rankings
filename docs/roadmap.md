# Roadmap

Ideas for later, roughly in order. Move items to "Done" with a date when they ship.

## Setup

- [x] Install Git and put the project under version control
- [x] Create a GitHub repository and publish `site/` with GitHub Pages: https://musgravedara-meta.github.io/gaa-hurling-rankings/
- [x] Choose a site name: The Sliotar Index
- [ ] Custom domain (later). Ideas: sliotarindex.com / sliotarindex.ie. Steps: buy it, add it under Settings → Pages → Custom domain, set the DNS records, then tick Enforce HTTPS

## Content and data

- [ ] Add each new result as it happens during the 2027 season
- [ ] Automate updates: a Claude skill or scheduled task that finds new results and adds them after checking them
- [ ] Cross-check the flagged rows in `docs/data-sources.md` against GAA.ie
- [ ] Extend history further back (2018–2021)

## Features

- [ ] County pages: rating history, best and worst results, record against each opponent
- [ ] Upcoming fixtures with predicted win chances
- [ ] Biggest upsets and biggest movers of the season
- [ ] Ranking position movement arrows (up/down since last week)

## Done

- [x] 2026-12-07: Elo engine, rankings table, rating chart, predictor, results list
- [x] 2026-12-07: National League results and championship-based tiers
- [x] 2026-12-07: Game-importance weights and full methodology write-up
- [x] 2026-12-08: Project reorganised into site/, docs/, tools/
- [x] 2026-12-08: On GitHub (musgravedara-meta/gaa-hurling-rankings) and live on GitHub Pages
