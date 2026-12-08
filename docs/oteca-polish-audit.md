# UI and gameplay polish audit — 2026-12-08

Scope: OFFLINE and castle-map-300. The public Oteca source is used as a behavioral reference, not as a source of copied code, drawings, music, fonts or branding. Reference revision: bc62b6c3a659f3ee389c2bc853aeff12017003a1.

## Reference evidence

- [Design specification, sections 8–12 and 16](https://github.com/yosuke444/oteca/blob/bc62b6c3a659f3ee389c2bc853aeff12017003a1/SPEC.md)
- [Page turn](https://github.com/yosuke444/oteca/blob/bc62b6c3a659f3ee389c2bc853aeff12017003a1/src/ui/common/PageTurn.tsx)
- [Pointer gestures](https://github.com/yosuke444/oteca/blob/bc62b6c3a659f3ee389c2bc853aeff12017003a1/src/scenes/Battle/useCardGesture.ts)
- [Mode-specific help](https://github.com/yosuke444/oteca/blob/bc62b6c3a659f3ee389c2bc853aeff12017003a1/src/ui/guide/ModeGuide.tsx)
- [Animation preferences](https://github.com/yosuke444/oteca/blob/bc62b6c3a659f3ee389c2bc853aeff12017003a1/src/fx/fxSettings.tsx)
- [Image loading](https://github.com/yosuke444/oteca/blob/bc62b6c3a659f3ee389c2bc853aeff12017003a1/src/ui/imageLoader.ts), [idle preloading](https://github.com/yosuke444/oteca/blob/bc62b6c3a659f3ee389c2bc853aeff12017003a1/src/ui/idlePreload.ts)
- [Tab ownership](https://github.com/yosuke444/oteca/blob/bc62b6c3a659f3ee389c2bc853aeff12017003a1/src/tabLock/tabGuard.ts)
- [Ranking and matchmaking deployment configuration](https://github.com/yosuke444/oteca/blob/bc62b6c3a659f3ee389c2bc853aeff12017003a1/worker/wrangler.toml)

## Implemented on this OFFLINE 4.1.57 draft

- Move arcade selection state initialization before startup audio configuration. A startup probe reproduced the original ReferenceError (activeCfg read before initialization), and passed after the fix.
- Cosmetic feedback duration: normal, fast, fastest. Does not change simulation speed, score, physics, turn deadlines, or rankings. Important text remains readable.
- Respect OS reduced motion and the global motion-off setting even if a game has rich motion selected. Default follows system/global preferences.
- Cancel cosmetic animations and remove transient particle/label elements on screen change and backgrounding, without cancelling game logic promises.
- Remember help disclosure open/closed state independently for each game.
- Release manifest SHA-256 updated. Startup mock comparison and 14 motion/help checks passed. Browser and two-device regression tests pending.

## Detailed improvements to consider

Priority | Improvement | OFFLINE | Castle map | Acceptance criteria
--- | --- | --- | --- | ---
P0 | Real startup smoke test | Load every game and title with audio controller enabled | Load map and open list/detail | No uncaught JS exceptions; no unexpected network
P0 | Gesture separation | Separate tap, hold, drag, cancel; clear held keys/pointers on blur | Keep map pan, pinch, marker taps distinct | A drag never triggers a tap; cancelled pointer cannot leave movement held
P0 | Motion lifecycle | Cancel obsolete visual layers; use bounded particle pools | Animate detail overlays, not the map viewport | No blocked input, orphaned overlays or endless drawing after closing
P0 | Storage integrity | Single writer per game session; no simultaneous overwrite; warn rather than silently fail | Preserve existing snapshot/stale-write checks; reconcile edits | Existing records survive update and two-tab conflict; corrupted data never replaced with empty state
P0 | Offline and error states | Distinguish unavailable, connecting, reconnecting, stale cache, retry | Distinguish offline tiles, missing data, outdated sources | Retry does not reset saved data; explicit source age; no false online/official status
P0 | Ranking authenticity | Authoritative validation, stable match IDs, transactional ledger | Public visit rankings optional, privacy-preserving | No client-submitted score treated as verified; no new payment or server contract without consent
P1 | Progressive disclosure | One principal action, optional details and game-specific settings | Concise history/access summary, full sources on demand | Primary action obvious; no duplicate controls or truncated text at 320/390 px
P1 | Navigation state | Restore selected game, focus and scroll position | Restore selected castle, scroll, map camera and filter | Back navigation preserves context; no involuntary map zoom
P1 | Tactile visual vocabulary | Brief button press, ink-like accent, start/result stamp | Visit stamp and collection milestone | Touch feedback is immediate; decoration never delays action
P1 | Stable information hierarchy | Name, mode, objective, status, actions | Castle name, location, visit status, access, evidence | Important information retained with animation off; do not rely on color alone
P1 | Learn-by-doing | Optional contextual tutorial and practice sandbox | Optional map/recording tips | Can skip/reopen; practice never changes ranked stats or real visit data
P1 | Resource lifecycle | Deduplicate image/audio loads; bounded cache; prioritize active scene | Load local assets after initial render, no unwanted map downloads | No automatic large data request; no startup delay; stop idle work while playing
P1 | Sound design | Separate music/effects; avoid repeated cues; resume only on permitted user gesture | Short original UI sounds, silence for map/emergency | No autoplay bypass, unlicensed tracks or new external audio URLs
P1 | Network state | Match start acknowledgements, sequence IDs, version handshake, rematch, reconnect grace | Update progress and resumable asset validation | Duplicate/lost messages tested; unrecoverable match clearly voided per rules
P2 | Collection and achievements | Earned badges, match history, personal records | Regional completion, 100/200 castle collections, historical period milestones | No forced grinding; no invented visit records; opt-in public profile
P2 | Result screens | Winner, reason, rate delta if verified, rematch or back | Visit details, changed totals, undo option | Accurate result even if animation skipped; actions accessible
P2 | Visual testing | Screenshots and touch interactions at narrow/normal/desktop sizes | Map, list, record, museum and access dialogs | Compare screenshots and test portrait, landscape, large text, reduced motion

## Existing work to retain

OFFLINE: existing BGM manager already performs 0.8-second fades, ducks BGM on certain effects, and stops audio when hidden. Preserve consent and approved pack rules. Existing stick logic cancels held inputs on pointercancel, lostpointercapture, blur, and visibility change. Do not rewrite these features merely to imitate the reference.

Castle map: current main includes record snapshots, stale-write protection, map gesture cancellation, and geolocation stop on backgrounding. Preserve them. The earlier castle scorebook branch has diverged from main; reconcile latest changes before any runtime release.

Oteca's specification explicitly acknowledges that client-side lockstep and matching two players' result reports do not prevent all cheating. Use its caching and matchmaking concepts, but do not equate them with authoritative validation. Its Cloudflare architecture is a reference only; costs, quotas, abuse prevention, privacy and deployment requirements must be verified separately.

## Release gate

Syntax and mock logic checks are not browser tests. Before release: browser boot at 320/390/768 px, real Safari touch gestures, offline launch after verified installation, two-device play/disconnect, storage migration and data preservation. For castle map, verify map shape and zoom remain unchanged by visual polish.
