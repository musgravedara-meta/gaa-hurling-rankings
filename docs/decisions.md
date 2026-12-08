# Decisions log

Why the rating system works the way it does. Add a dated entry whenever a setting or formula changes.

## 2026-12-07: Starting point

- **Decision:** every county starts at 1500 (tier 1) or 1350 (tier 2), and five seasons of results (2022–2026) decide the order.
- **Why:** there's no trustworthy official ranking to start from. Replaying history is the standard Elo approach (as used by FiveThirtyEight and Club Elo). Lowering the tier-2 start to 1250 left the ranking order unchanged.

## 2026-12-07: Margin of victory counts, goals don't get a bonus

- **Decision:** the margin is the real score difference (a goal = 3 points), scaled with a logarithm and damped for big favourites (FiveThirtyEight's formula).
- **Why:** the margin says more about strength than win/loss alone. A goal bonus would double-count, because a goal is already worth its 3 points on the scoreboard.

## 2026-12-07: Draws and penalty shoot-outs

- **Decision:** level scores count as 0.5 each, including games won on penalties.
- **Why:** the hurling itself finished level; a shoot-out says little about team strength.

## 2026-12-07: Winter pull toward the tier average (not the overall average)

- **Decision:** each 1 January, ratings move 20% toward the average of the tier the county plays in that year.
- **Why:** pulling toward the overall average quietly added points to the closed Joe McDonagh group every year, and Laois ended up above Tipperary. Using the tier average fixed this, and it means promotion lifts a county and relegation lowers it.

## 2026-12-07: National League added

- **Decision:** league Divisions 1A, 1B and 2A from 2022–2026 are included. Counties that only play Division 2 (Derry, Donegal, Mayo, Tyrone) are skipped.
- **Why:** championship barely mixes the tiers, so the system couldn't tell that Waterford are much stronger than Offaly or Laois. The league is where they meet. After adding it, every 2026 Liam MacCarthy county except Kildare ranked above every Joe McDonagh county.

## 2026-12-07: Game importance weights

- **Decision:** All-Ireland final ×1.5; All-Ireland QF/SF and provincial/Joe McDonagh finals ×1.2; preliminary QF ×1.1; league finals ×1.0; league round games ×0.8; everything else ×1.0.
- **Why:** big games should count for more, as in the World Football Elo Ratings. Teams experiment in league round games. A flat title bonus was rejected because it creates points from nothing and inflates ratings over time.
