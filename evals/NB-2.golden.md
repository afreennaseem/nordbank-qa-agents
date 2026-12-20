# NB-2 golden answer key (written by hand, not by Claude)

## Gaps a good analyst should find
| # | Gap | Keyword the agent should mention |
|---|---|---|
| 1 | Is the daily limit inclusive? | inclusive, exclusive, 50.000 |
| 2 | Is the current transfer counted in the daily total? | current transfer, total |
| 3 | What counts toward the limit? | payments, failed, own accounts |
| 4 | Per customer or per account; when does the day reset? | per account, reset, midnight |
| 5 | Rounding or rejection above 2 decimals | decimals, rounding, reject |
| 6 | Zero, negative and non-numeric input | negative, zero, letters |
| 7 | Exact balance and overdraft | overdraft, balance |
| 8 | Maximum for a single transfer | single transfer, maximum |

## Boundary values a test design must cover
0 · 0,01 · 49.999,99 · 50.000,00 · 50.000,01 · full balance · 10,555 · -10

## Notes
- Written by: Afreen 