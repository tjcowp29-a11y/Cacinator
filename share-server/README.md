# Cacinator personalized share cards

This is a separate, stateless Next.js backend. GitHub Pages still hosts the actual game.

1. In Vercel, import the existing Cacinator GitHub repository.
2. Set the Root Directory to **share-server** and the Framework Preset to **Next.js**.
3. Deploy with the free Hobby plan if the project qualifies. No database, API keys or environment variables are required.
4. Ensure the production domain is public and does not require Vercel Authentication.
5. In the main repository's share-lineup.js, set SHARE_ORIGIN to the production URL (for example, https://YOUR-PROJECT.vercel.app/). Bump the share script version in index.html.

The public /s/[payload] route returns HTML with per-lineup Open Graph and X card metadata. /api/card/[payload] renders the 1200×630 PNG. When a person opens the share page, they are redirected by JavaScript to the exact lineup in the GitHub Pages game. The payload is validated but, like the original client-side game, is not cryptographically verified.


## Daily leaderboard

The daily leaderboard uses the same Next.js deployment and a persistent Upstash Redis database. Free play and local daily saves work even before storage is connected.

1. In the existing Cacinator Vercel project, connect an Upstash Redis database (choose the free tier if available). Alternatively, create an Upstash Redis database and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in the Vercel project's production Environment Variables. The API also recognizes `KV_REST_API_URL` and `KV_REST_API_TOKEN` from the marketplace integration. Never add these secrets to GitHub or browser JavaScript.
2. Redeploy the production project. Visit `/api/leaderboard` on the production Vercel domain; a successful response includes today's Eastern date, an entry count, and entries instead of a storage-unavailable message.
3. Open Daily challenge on GitHub Pages. Locking the lineup automatically posts it under a stable anonymous alias; a custom nickname is optional. If the network or storage fails, the result remains saved and the player can retry from the leaderboard. Earlier locally completed results are not auto-published.

The server checks today's exact six school/year options, player IDs, positions, unique player names, team rating and deterministic outcomes. Public entries include a nickname, record, OVR and lineup. A browser-generated identifier is hashed server-side for duplicate checks. Both nickname and browser are limited to one result per day; anonymous aliases are derived from the hashed browser token.  without sign-in this is best-effort, not proof of one entry per person. Rankings use wins then OVR, share ranks for equal scores, and preserve older dates. Today's lineup details are hidden in the UI until the player locks their own lineup, but the public API is not an authentication barrier.

### Updating player data or simulation rules

When changing `players.js` or the daily/simulation rules in `app.js`, regenerate and commit the verifier snapshot from the repository root:

```sh
node share-server/scripts/sync-leaderboard.mjs
node share-server/scripts/test-leaderboard.mjs
```

The checked-in generated module lets Vercel deploy from the `share-server` root without relying on files outside it. Server and browser deployments must use compatible data. The API rejects mismatched scores instead of silently altering a completed game. Existing leaderboard entries are preserved.
