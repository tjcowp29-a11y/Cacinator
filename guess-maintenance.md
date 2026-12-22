# Guess the CAC Player
The live 32–0 draft database is unchanged. Guess the CAC Player uses a separate current-season snapshot from the official 11 NESCAC roster pages and cumulative-stat pages (source URLs included per player), audited Dec. 19, 2026. The pool includes every currently rostered player with at least 5 MPG and games played >= 25% of team games. Class year is the official roster class or, for graduation-year listings, the corresponding 2026–27 class. The 127 initial players include 21 eligible players not present in the draft database. The Bates stats list Keenan Sparks, but the current roster does not and his old bio returns 404; he is not in the pool.

Daily selections are deterministic in America/New_York; Sunday answers must average 5–15 MPG. Each separate small black silhouette is a background-removed mask of the player's roster photo (only one is requested if revealed). A separate optimized local roster thumbnail loads on game completion, avoiding external-image failures. No full headshot is preloaded. The individual assets are intentionally named with opaque IDs. Static client-side games are not cheat-proof.

To update the pool or statistics, append a new dated entry to GUESS_CAC_SNAPSHOTS in guess-data.js, with an effective date of the next Eastern day (never overwrite an existing day's snapshot). Keep the existing snapshot/assets for historical puzzles and local records. Generate masks for any new/changed portraits with the same opaque ID convention, and update the script cache version in guess.html. The initial statistics are a frozen snapshot, not an automatically refreshed feed.

Run `node guess-cac.test.cjs` for the deterministic game/data checks. Guess trophies and results are stored in a distinct localStorage key, independent of draft progress.

## Anonymous daily community statistics
The result screen posts a completed puzzle (never an in-progress attempt) to the existing Vercel project at `/api/guess-stats`. The browser uses a separate randomly generated local identifier; the server hashes it with a stats-specific namespace. Redis stores only a daily score bucket per hashed identifier and aggregate counts. No public nickname, guessed player IDs, raw browser token, or answer is stored in the stats keys. The public GET response is aggregate-only; the POST response includes the submitted browser's rank/percentile. A first recorded result per date and puzzle revision is immutable and retries are idempotent. December 22, 2026 is explicitly revised (revision 2) with a 15+ MPG answer; this date only uses a separate stats namespace and resets older browser attempts on refresh. All other dates remain revision 1 and Sunday eligibility is unchanged. The panel can refresh as more players finish the daily puzzle.

The server validates the eligible guess list, unique guesses, daily answer, and that the result is finished. Client-side puzzles still cannot prove that a human solved unaided. Daily stats include only counted, completed results from the current date; older local results are not backfilled. Percentile excludes the player's own result and counts only strictly worse outcomes (including unsolved results); ties are not counted as beaten. Average guesses uses successful solves only.

After changing or appending snapshots, regenerate the compact server verifier snapshot and commit both browser/server data together from the repository root:

```sh
node share-server/scripts/sync-guess-stats.mjs
node share-server/scripts/test-guess-stats.mjs
node guess-cac.test.cjs
```

The endpoint uses the same existing Upstash REST environment variables as the draft leaderboard, with separate date-scoped Redis keys. No additional database or credential is needed. Vercel and GitHub Pages must both deploy the change; if the endpoint is unavailable, the player's local game is not affected and Refresh retries the submission.
