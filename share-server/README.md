# Cacinator personalized share cards

This is a separate, stateless Next.js backend. GitHub Pages still hosts the actual game.

1. In Vercel, import the existing Cacinator GitHub repository.
2. Set the Root Directory to **share-server** and the Framework Preset to **Next.js**.
3. Deploy with the free Hobby plan if the project qualifies. No database, API keys or environment variables are required.
4. Ensure the production domain is public and does not require Vercel Authentication.
5. In the main repository's share-lineup.js, set SHARE_ORIGIN to the production URL (for example, https://YOUR-PROJECT.vercel.app/). Bump the share script version in index.html.

The public /s/[payload] route returns HTML with per-lineup Open Graph and X card metadata. /api/card/[payload] renders the 1200×630 PNG. When a person opens the share page, they are redirected by JavaScript to the exact lineup in the GitHub Pages game. The payload is validated but, like the original client-side game, is not cryptographically verified.
