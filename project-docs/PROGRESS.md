# CHAOS CLUB: DEVELOPMENT PROGRESS

## Current Phase
Phase 1: Project Foundation

## Rules for this file
Update after every development session. Never mark a feature complete unless it has been implemented AND tested.
"Planned" is not "done".

## Planning and Documentation
- [x] Project documents reviewed
- [x] Technical decisions approved by owner (see DECISIONS.md)
- [x] PROJECT_STRUCTURE.md updated
- [x] PROGRESS.md cleaned
- [x] DECISIONS.md created
- [x] Architecture proposals P-1 to P-7 approved
- [x] Proposals P-8, P-9 and P-10 approved (by owner delegation)
- [x] Scoring rules approved (D-026), content approved (D-027)

## Phase 1: Foundation
- [x] Prerequisites verified (Node 24.11.1, npm 11.6.2, Git 2.52.0, Docker 29.9.2, Compose 5.6.1)
- [x] Git repository initialised
- [x] Next.js web app created and confirmed running at localhost:3000
- [x] npm workspaces linked (root package.json, web + server + shared): npm install succeeded; server resolves @chaos/shared
- [x] Shared package: 7 Vitest tests pass (npm test)
- [x] Server package: typecheck passes, server starts on port 4000 and loads shared + .env
- [x] Server /health page confirmed in browser
- [x] PostgreSQL 16 running via Docker Compose (healthy, accepting connections)
- [x] Prisma 7.10.1 installed (security patch), client generated, typecheck and db:check pass
- [x] Server production audit clean (npm audit --omit=dev: 0 vulnerabilities)
- [x] 7 moderate dev-tool warnings (minimatch via typescript-eslint, web linting only) reviewed; plain `npm audit fix` does not clear them; ACCEPTED, re-check when web tooling updates. Never use `npm audit fix --force`.
- [x] First migration (20261114054931_init) applied; db:check connects and reads 0 rows
- [x] Prisma migration committed to Git
- [x] Vitest configured and verified
- [x] Prettier verified (npm run format)
- [x] First Git commit made (18498ba, .env excluded)
- [x] Web foundation: theme, fonts, layout, Framer Motion + Lucide (verified: lint, build, browser render, background glow, phone width on iPhone 16 size; Console errors not reported)
- [x] Design system components: Button, Card, Badge, Avatar (verified: lint, build, desktop and phone rendering, Tab focus, press, Console; /design preview is development only)
- [ ] Modal and Timer components (built when the room screens need them)
- [ ] Link web to @chaos/shared (needs next.config.ts reviewed) and move avatar/color lists into shared
- [x] Homepage (hero with example room, Choose Your Chaos cards, How it works, How to play, footer): verified on desktop and phone width
- [x] Footer pages: About, Contact, Privacy, Terms built and verified. Contact, Privacy and Terms are DRAFTS needing owner review and a real contact email.
- [ ] Homepage Create/Join Room buttons working (needs the room system)
- [x] Web linked to @chaos/shared (avatar and color lists moved into shared): verified (11 tests, typecheck, lint, build)
- [x] Web linked to @chaos/shared (avatar and color lists moved into shared): verified (11 tests, typecheck, lint, build)
- [x] Room rules (RoomManager) and shared event contracts: 26 server tests and 17 shared tests pass, typecheck clean
- [x] Socket.IO room events, validation, rate limiting: 8 real-client tests pass (37 server tests total), typecheck clean, server starts
- [x] Server /health after the socket changes confirmed (shutdown with Ctrl + C still to confirm)
- [x] Website room flow, part 1: lint, build and 38 server + 17 shared tests pass; create, join, lobby, live updates, copy and share confirmed in Chrome and Brave. Still to confirm individually: refresh reconnect, invite-link join, Offline badge, Leave, wrong code.
- [x] Website room flow, part 2: game picker, start button, countdown, kick buttons, available-games setting. Verified: 39 server + 17 shared tests, typecheck, lint, build; countdown and game phase worked in two real windows.
- [x] Phone test over Wi-Fi: homepage, game server health page and joining a room from a real phone all worked (website dev server reads WEB_ORIGIN for allowedDevOrigins)
- [x] Four-window test with four separate sessions (normal, incognito, second browser, real phone): worked, including full room, kick and rejoin, host handover, phone lock and reconnect, refresh
- [x] Single-program production mode (website + game server on one address): owner reports it works
- [x] Deployed on Render free tier by the owner (not checked by me; live checks to be reported by owner)
- [ ] SECURITY: private word reveal for the Impostor game (D-035, D-036). Implemented with automated tests. NOT COMPLETE until: (1) npm test passes, including server/tests/secretSecurity.test.ts, and (2) the owner's manual multi-window checks pass (see chat).
- [ ] Create Room
- [ ] Join Room
- [ ] Multiplayer lobby (host controls, kick, leave, per-game minimum players)
- [ ] Reconnection after refresh
- [ ] Socket.IO browser connection

## Games (do not start until the multiplayer foundation works)
- [x] Who's Most Likely To? (2-4 players): server module and screens verified by owner (70 server + 20 shared tests, voting, reveal, results, play again, phone)
- [ ] Impostor Word Game (3-4 players). Words approved; server module VERIFIED (95 server + 23 shared tests, typecheck, build). Screens written and the game switched on: NOT yet verified with real windows.
- [ ] Roast Your Friends (2-4 players). Prompts approved; server module and screens written and the game switched on: NOT yet verified (owner has not yet reported the server test results).
- [ ] The Fake Answer (2-4 players). 112 trivia questions (owner to check answers). Server module and screens written and the game switched on in the server: NOT yet verified. Homepage card still says Coming soon.
- [ ] Draw It Wrong (2-4 players). Words, server rules, live relay and screens (canvas, tools, guessing, replay) written and the game switched on in the server: NOT yet verified. Homepage card still says Coming soon.

## Testing
- [ ] Two-player testing
- [ ] Three-player testing
- [ ] Four-player testing
- [ ] Mobile testing
- [ ] Automated tests (Vitest)
- [ ] Automated multi-session tests (Playwright)

## Known Bugs
None recorded yet.

## Notes
- A leftover `next dev` server was still running on port 3000, so the dev server moved to 3001. Always stop old servers with Ctrl+C before starting new ones.
- The Network address shown by `next dev` may be a virtual adapter. Use the Wi-Fi IPv4 address from `ipconfig` for phone testing.

## Accepted risks
- 7 moderate npm audit warnings in web linting tools (minimatch via typescript-eslint). Dev-only, not in the game server.

## Next Task
Verify Draw It Wrong with real windows and a real phone (drawing on touch is the riskiest part). Then verify Roast and The Fake Answer, run the manual private-secret checks on the live site, and switch the homepage cards on for verified games. After that: final review (word filter, legal pages, contact email) and the remaining roadmap items (profiles, leaderboards, share cards, admin panel).


## Player capacity upgrade — implemented; automated checks pass; playtests pending (updated 2026-11-28)

- [x] Shared room maximum and all five game maximums raised to 10 (Impostor minimum remains 3).
- [x] Added five player colors for distinct identities in a ten-person lobby.
- [x] Server-side room-capacity validation remains authoritative; room join check is synchronous before the player is added.
- [x] Scaled timer defaults for larger Who’s Most Likely To, Roast and Fake Answer rooms.
- [x] Impostor above four players limited to four rounds with shorter clue turns.
- [x] Draw It Wrong uses one artist round each for rooms of six or more; artist points capped at three per round.
- [x] Impostor clues are verbal-only; the website records turn completion, not clue text.
- [x] Private secret reveal discards late server responses after Hide & Pass or when the page is backgrounded.
- [x] Updated lobby and marketing copy for 2–10 players.
- [x] Automated checks run by the owner on Windows (2026-11-28): 194 server tests and 40 shared tests pass, typecheck passes, web lint passes, production build passes. (One lint error in GameSection.tsx, a setState inside an effect, was fixed.)
- [ ] Large-room game tests: only a timer and round-count check exists for the five games at ten players (playerCapacity.test.ts). Full 5 to 10 player playthroughs of Who's Most Likely To, Roast, The Fake Answer and Draw It Wrong are not automated yet.
- [ ] Complete ten-browser end-to-end playthroughs and mobile/tablet checks.
- [ ] Review and resolve any remaining hidden player-count assumptions.


## Multi-impostor option update

Implemented automatic impostor counts (1 for 3–5 players, 2 for 6–10) with a host override. Host options are constrained by room size: 2 from 6 players and 3 from 8. Each player still casts one secret vote; only a uniquely top-voted impostor is caught and gets the final guess. Other impostors can remain hidden until the round result and earn survival points. The automated tests, typecheck, lint and production build have since been run by the owner and pass (see above). Real playthroughs of the multi-impostor mode, with 6 or more players and the host override, are still pending.
