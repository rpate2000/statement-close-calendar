# Statement Close Calendar

Should operations sign off today's bank statements, or hold the close pending evidence? This synthetic SQL portfolio exercise audits deliveries, not underlying transactions. It treats a missing file, an ambiguous latest version, a missing or conflicted preceding statement, and a broken balance chain as different exceptions.

Open `index.html` or serve this directory locally. Seven controls change the result immediately; the calendar stamps and evidence CSV reconcile to the same account-day population. The browser includes 96 synthetic accounts and 28 displayed business days, plus one prior-day buffer. It does not load the full corpus.

## Observed result

The audited corpus contains **6,843,331 actual synthetic delivery facts** over **6,300,000 expected account-days** (15,000 accounts × 420 business days). At 16:40 UTC on final business day, prior balance tolerance zero, **13,257** of 15,000 are ready; **350** files are missing, **178** latest-version conflicts, **515** pending prior evidence, and **700** balance breaks. At 14:10 UTC with the same tolerance only **5,711** are ready. At 18:30 and 700 minor units tolerance 13,735 are ready, yet 291 conflicting versions remain. These are separate simulations; the combined last case doesn't isolate the effect of one policy change.

The browser baseline renders **316 exceptions across 2,688 account-days**. The tested combination of East bank, USD, Core accounts, seven days, 14:10 UTC and 700 minor units returns **14 exceptions from 28 account-days**; exact CSV counts match. Mobile 390 px, desktop 1440 px, keyboard, reduced motion and reset were verified in Chromium.

## Technical evidence

| Skill | Working evidence |
|---|---|
| SQL windowing, grouping, time bounds, and exception joins | [close.sql](close.sql), [observed execution plans](audit.txt) |
| Data engineering and test parity | [ledger.py](ledger.py): deterministic generator plus independent procedural classifier; nine scope/policy comparisons to SQLite |
| Decision dashboard, semantic accessible table, live comparison, CSV | [index.html](index.html), [app.js](app.js), [entry-script regression](demo_test.cjs) |
| Optional browser QA harness | [browser_check.cjs](browser_check.cjs): for a Playwright installation with Chromium |

`python ledger.py` runs the full audit in memory with Python 3 / SQLite. `python ledger.py --demo` regenerates versioned demo data. `node demo_test.cjs` exercises the dashboard entry script with a DOM shim. To run optional headless browser QA, install Playwright and set `CHROMIUM` to an installed Chromium binary.

The execution plan changed from `SCAN delivery` plus an ordering temp B-tree to `SEARCH delivery USING COVERING INDEX ix_delivery_day_cover (day>? AND day<?)` with the business-day-bounded covering index. Grouping still uses a temp B-tree; this comparison is a plan observation, not a claimed runtime speedup.

## Controls and limits

The grain is one delivered account statement version/event, with a synthetic bank, currency, intraday arrival, opening balance, and closing balance. The deterministic generator uses seed 197. A higher version supersedes earlier versions visible at the cutoff; differing balances in multiple deliveries of the same highest version block sign-off. The preceding business day's selected statement is assessed at the same hypothetical daily cutoff. Accounting uses integer minor units; the evidence never combines currencies into a misleading total.

Dates use weekday filtering plus five selected modeled holidays, not any bank's real calendar. There is no file protocol, approval signing, production feed, intraday sequencing within a file, or transaction matching. No employer or customer data. SQL is a portfolio demonstration, not claimed production SQL work.
