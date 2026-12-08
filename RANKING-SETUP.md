# OFFLINE オンラインランキング（4.1.73）

GitHub Pages is static. The ranking API is implemented here but **not hosted automatically**.
No third-party paid service, API key, real name, or email is required.

## Local verification (Node.js 20+)
Run `node rank-test73.cjs`, then `node rank-server.cjs`.
Open `http://127.0.0.1:8787/profile.html`; register an anonymous public profile and open ranking.html.
For real Internet play, run the server on an HTTPS host/reverse proxy, with persistent storage.
Set `OFFLINE_RANK_DATA` to a non-public absolute file path outside the repository, and `OFFLINE_RANK_ORIGIN=https://azutaku202.github.io` if the front end remains on GitHub Pages. Set `window.OFFLINE_RANK_API` in match-config.js to your deployed HTTPS URL ending in /api/rank/. Do not publish ledger.json or authentication tokens.
Default bind is localhost. To bind elsewhere set HOST explicitly; protect it with HTTPS and deployment-level abuse controls.

Current implementation: device-bound anonymous public accounts, per-game Elo (initial 1500, K=24), up to 100 ranked entries, public stats, duplicate protection, account deletion, two matching authenticated reports. PeerJS random two-player games only; friend rooms, handicaps, STAR CORE multiplayer, legacy relay and abandoned games are excluded. This is an experimental mutual-report leaderboard, not server-authoritative anti-cheat. Two colluding clients can still falsify results. Do not use it for prizes or official tournaments without additional validation. The server does not auto-start or incur external-service charges.
