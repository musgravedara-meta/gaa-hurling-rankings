# Data sources

All results in `site/data/results.csv` were taken from the verbatim match boxes on these Wikipedia pages (read 7 December 2026). Scores were copied as printed, never estimated.

| Competition | Seasons | Source pages |
|---|---|---|
| Munster SHC, Leinster SHC, All-Ireland SHC | 2022–2026 | `https://en.wikipedia.org/wiki/<year>_All-Ireland_Senior_Hurling_Championship` |
| Joe McDonagh Cup | 2022–2026 | `https://en.wikipedia.org/wiki/<year>_Joe_McDonagh_Cup` |
| National Hurling League, Divisions 1A, 1B, 2A (Division 2 in 2025–26) | 2022–2026 | `https://en.wikipedia.org/wiki/<year>_National_Hurling_League` |

## Rows to double-check

These are also flagged in the `notes` column, and the validator lists them as NOTE lines.

| Game | Issue |
|---|---|
| 2023 Joe McDonagh Cup Round 3, Kildare v Kerry | Date not on Wikipedia; 22 April assumed from the other Round 3 games. Venue unknown. |
| 2025 Munster final, Limerick v Cork | Level after extra time (2-27 to 1-30); Cork won 3-2 on penalties. Rated as a draw. |
| 2026 NHL Division 1A Round 6, Waterford v Tipperary | Wikipedia says postponed due to bereavement but also prints a 15 March result (1-23 to 2-24). |
| 2022 Joe McDonagh Cup Round 4, Kerry v Offaly | Offaly's listed scorers add up to 4-22, but the score box says 4-23. Box total used. |
| 2026 NHL Division 2 Round 4, Laois v Kerry | Score line garbled on Wikipedia; recorded as 1-18 to 1-17 from the printed totals (21–20). |

## Not included

- Counties that only play National League Division 2 (Derry, Donegal, Mayo, Tyrone): their games are in the file but the engine skips them.
- Division 2B and below, the Christy Ring Cup and lower championships.
- Seasons before 2022.

## Adding new data

When adding results, record the source and any doubts here. Better sources to cross-check against: GAA.ie fixtures and results, and county board match reports.
