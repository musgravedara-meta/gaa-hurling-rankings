# How the ratings are calculated

The full maths behind the rankings, for anyone who asks how a rating was worked out. The code is in `site/js/elo.js`; every number here is a setting in `DEFAULTS` at the top of that file.

This is a standard Elo rating system, as used in chess and in football's World Football Elo Ratings, with four common additions: home advantage, margin of victory, game importance, and a pull toward the average between seasons. 

## 1. Starting ratings

No hand-picked starting order is used. Each county starts at:

- **1500** if it played Munster or Leinster SHC in its first season in the data (tier 1)
- **1350** if it played in the Joe McDonagh Cup instead (tier 2)

The system then works through every result since January 2022 (about 500 games). The results then decide the order. As a check, lowering the tier-2 start from 1350 to 1250 shifted ratings down somewhat but left the ranking order exactly the same.

## 2. Before each game: the expected result

Each team's rating is compared, with home advantage added to the home side:

```
D = R_home − R_away + H        (H = 60 at the home side's ground, 0 at a neutral venue)

E_home = 1 / (1 + 10^(−D / 400))
E_away = 1 − E_home
```

`E` is the expected score: the chance of winning, with a draw counted as half a win. A 400-point gap means the stronger team is expected to score about 10 times as much as the weaker one (about 91%). Some reference points:

| Rating gap | Stronger side's expected score |
|---|---|
| 0 | 50% |
| 50 | 57% |
| 100 | 64% |
| 200 | 76% |
| 400 | 91% |

## 3. After the game: the actual result

```
S_home = 1 for a win, 0.5 for a draw, 0 for a loss
```

Games level after extra time and decided on penalties count as draws (0.5 each), because the scoreline was level.

## 4. Margin of victory

The margin is the real score difference: total points, where a goal is worth its three points on the scoreboard, exactly as in the official result. **Goals get no extra bonus.** For example, 2-20 against 0-24 is 26 against 24, a two-point win, the same as winning 0-22 to 0-20.

Bigger wins move ratings more, but with diminishing returns (a logarithm), and the effect is damped when the favourite wins big, so that strong teams can't inflate their ratings by beating weak ones:

```
M = ln(margin + 1) × 2.2 / (D_winner × 0.001 + 2.2)        (M = 1 for a draw)
```

`D_winner` is the winner's rating gap from step 2 (positive if the favourite won, negative for an upset). This formula comes from FiveThirtyEight's NFL Elo model. Typical values:

| Margin | ln(margin + 1) |
|---|---|
| 1 point | 0.69 |
| 3 points | 1.39 |
| 6 points | 1.95 |
| 10 points | 2.40 |
| 20 points | 3.04 |

## 5. Game importance

Bigger games move ratings more. The weight `W` is the first rule in this list that matches:

| Game | W |
|---|---|
| All-Ireland final | 1.5 |
| All-Ireland preliminary quarter-final | 1.1 |
| All-Ireland quarter-final or semi-final | 1.2 |
| Munster, Leinster or Joe McDonagh final | 1.2 |
| National League final, semi-final or play-off | 1.0 |
| National League round game | 0.8 |
| Everything else (provincial and Joe McDonagh round robins) | 1.0 |

League round games are weighted lower because counties experiment with players in spring. There is **no flat bonus for winning a title**: points are never created from nothing. Winning a final is rewarded because the game itself counts for more, so beating a strong side in an All-Ireland final is one of the biggest gains of the year.

## 6. The update

```
Change = K × W × M × (S_home − E_home)        (K = 24)

R_home(new) = R_home + Change
R_away(new) = R_away − Change
```

Whatever one team gains, the other loses, so no points are created or destroyed within a game.

## 7. Between seasons

On 1 January each year every rating moves 20% of the way toward the average of the tier the county will play in that year:

```
R(new season) = Tier average + 0.8 × (R − Tier average)
```

A county's tier for a season comes from its championship: playing Munster or Leinster SHC makes it tier 1, otherwise (Joe McDonagh) tier 2. This reflects changes in panels and management over the winter. It also means a county promoted to Leinster or Munster is pulled up toward the top tier, and a relegated county is pulled down. Until a new season's championship results are entered, the previous season's tiers are used.

## 8. Which counties are rated

Every county that has played Liam MacCarthy or Joe McDonagh hurling in the data. Counties that only appear in National League Division 2 (Derry, Donegal, Mayo, Tyrone) are skipped, along with their games.

---

## Worked example: 2026 All-Ireland final

Galway 1-18 (21 points) v Limerick 1-29 (32 points), Croke Park (neutral).

| Step | Calculation | Value |
|---|---|---|
| Ratings before | Galway 1729.0, Limerick 1784.4 | |
| Gap (Galway's view) | 1729.0 − 1784.4 + 0 (neutral) | −55.4 |
| Galway's expected score | 1 / (1 + 10^(55.4 / 400)) | 0.421 |
| Result for Galway | loss | 0 |
| Margin multiplier | ln(11 + 1) × 2.2 / (55.4 × 0.001 + 2.2) = 2.485 × 0.975 | 2.424 |
| Weight | All-Ireland final | 1.5 |
| Change | 24 × 1.5 × 2.424 × (0 − 0.421) | **−36.7** |
| Ratings after | Galway 1692.3, Limerick 1821.1 | |

Limerick gained 36.7 points: an 11-point win in the biggest game of the year, against a side only 55 points below them. The same result in a league round game (W = 0.8) would have been worth 19.6.

## Worked example: home advantage and a narrow win

2026 Munster final: Cork 2-17 (23) v Limerick 1-21 (24) at Páirc Uí Chaoimh (Cork at home).

- Ratings before: Cork 1743.0, Limerick 1762.2
- Gap: 1743.0 − 1762.2 + 60 (home) = +40.8, so the home advantage made Cork slight favourites
- Cork's expected score: 1 / (1 + 10^(−40.8 / 400)) = 0.559
- Margin multiplier: ln(1 + 1) × 2.2 / (−40.8 × 0.001 + 2.2) = 0.693 × 1.019 = 0.706 (an away win against the favourite, so slightly boosted, but a one-point margin keeps it small)
- Change: 24 × 1.2 × 0.706 × (0 − 0.559) = **−11.4** for Cork, +11.4 for Limerick

## Settings summary (site/js/elo.js)

| Setting | Value | Meaning |
|---|---|---|
| base | 1500 | starting rating for tier-1 counties |
| tier2Start | 1350 | starting rating for counties first seen in the Joe McDonagh Cup |
| k | 24 | how fast ratings move, before the margin and importance multipliers |
| homeAdv | 60 | Elo points given to the home side at a non-neutral venue |
| seasonCarry | 0.8 | share of the gap to the tier average kept over the winter |
| weights | see section 5 | game-importance multipliers |

