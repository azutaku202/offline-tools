# OFFLINE competitive platform
## Current status
The public client uses PeerJS direct channels when OFFLINE_MATCH_API is unset. The host can change game state. A nickname or peer agreement is not proof of a fair match. No ranked server is configured. Do not represent local scores or casual matches as official ranks.
## Competitive rules
- Independent ratings for reversi, tic-tac-toe, shogi, memory, air hockey, both magnet hockey variants, bomber, pinball score duel and breakout score duel.
- STAR CORE: distinct 1v1 ruleset. Existing 2–4-player FIELD TRIAL remains casual until authoritative multiplayer simulation and rating are validated.
- Falling puzzle and germ puzzle: equal-seed score duels, not yet online.
- Dice, coin and guessing: casual results until a meaningful competitive and verified ruleset exists.
- Initial 1000, K=32, scale 400, draw 0.5. See server/rating-core.cjs; endpoints not implemented.
## Server requirements
1. Opaque account ID separate from nickname, revocable credential, server-side secure verifier. No secrets in GitHub.
2. Explicit consent, profile deletion, request rate limits. Do not collect real names or unrelated application data.
3. Server-issued match ID, fixed roster, game/protocol/rules version, seed, deadline and start acknowledgement. Match similarly rated players, widening gradually.
4. Authoritative game simulation or validated action-log replay; never trust a host score or client winner. Hide secret game information from opponents.
5. Commit both rating changes and ledger in one database transaction with unique match_id. Disconnect before start voids match. Reconnect grace and forfeiture require validated rules.
6. Cache top 100 and self rank; paginate by stable snapshot cursor, show timestamp and offline stale state. Opt-in visibility.
7. Separate casual, practice and ranked queues; cancel search immediately; maintain fully offline single-player modes.
## UI roadmap
One profile, game selection, mode selection, matchmaking, opponent preview, countdown, play, result (rating change and rematch), optional history/replay. Hide setup during play. Optional medals, achievements, daily challenges, replay and spectator. Respect motion/audio settings.
## Deployment gate
No paid plan, database deployment or automatic traffic authorized by this change. Real server, resource limits, per-game validation and two-device tests required before enabling ranked mode. A public static PWA cannot provide authoritative global ratings by itself.
