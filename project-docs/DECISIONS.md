# CHAOS CLUB: DECISIONS LOG

Architecture is never changed silently. Every change is recorded here with the owner's approval.

## Approved decisions

| ID | Area | Decision |
|---|---|---|
| D-001 | Architecture | Separate `server/` process in the same repository. Next.js serves the frontend; Node.js + Socket.IO handles real-time multiplayer. |
| D-002 | Shared code | Common shared package for types and validation contracts. |
| D-003 | Database | PostgreSQL via Docker Compose for local development. |
| D-004 | Redis | Optional for now. In-memory room state first, behind a storage interface so Redis can be added later. |
| D-005 | Tooling | **Updated:** Node.js 22 or newer LTS (owner develops on Node 24.11.1), npm, Vitest. Root `package.json` declares `engines: node >=22`. |
| D-006 | Testing | Playwright for end-to-end multiplayer tests. |
| D-007 | Hosting | Plan for Railway initially; stay portable. **No deployment and no paid services without explicit owner approval.** |
| D-008 | Player capacity (updated 2026-11-27) | Room capacity is 2–10. Most Likely To, Roast, Fake Answer and Draw It Wrong support 2–10; Impostor supports 3–10. Enforced by the server and displayed in the lobby. |
| D-009 | Impostor | Related-word mode first. No-word mode is a future optional feature. |
| D-010 | Accounts | Guests need no registration. Initial version has a secure admin-only login. Player accounts and personal stats come later. |
| D-011 | Language | English first. Content architecture ready for future Hinglish. Appropriate moderation. |
| D-012 | Content | Original datasets, 100+ items per relevant game, reviewed by the owner before finalizing. |
| D-013 | Layout | Monorepo with `web/`, `server/`, `shared/` folders. Replaces the earlier plan of `src/` at the root. |
| D-014 | Sound | Properly licensed free sounds or original generated sounds. |
| D-015 | Process | Games do not start until the multiplayer foundation works. Beginner-friendly explanations for every command. Never assume a tool is installed. |
| D-016 | Database access | (P-1) Prisma and database access live in `server/` only. The web app never talks to the database; the admin panel calls a server HTTP API. |
| D-017 | Identity | (P-2) Reconnection uses a random session token in `sessionStorage`, one per browser tab. |
| D-018 | Secrets | (P-3) Per-player state projection: the server sends each player only what they may see. Secrets go only to the owning socket. |
| D-019 | Admin login | (P-4) Single admin account, password hash from environment variables, secure httpOnly session cookie. Database admin users later. |
| D-020 | Ports | (P-5) Web 3000, server 4000, PostgreSQL 5432. |
| D-021 | Content storage | (P-6) JSON files in `content/en/`, loaded into PostgreSQL by a seed script. |
| D-022 | Scoring | (P-7) Scoring rules for all five games are written and approved by the owner BEFORE any game is implemented. |
| D-023 | Server runtime | (P-8) The server runs TypeScript directly with `tsx` (no build step) in development and, initially, production. Revisit before the first deployment. |
| D-024 | Naming and env | (P-9) The web package keeps the name `web`. One root `.env` serves the server and Docker; the website reads `web/.env.local` when needed. |
| D-025 | Prisma | (P-10) Prisma pinned to 7.10.1 (upgraded from 7.10.0 on 2026-11-14 to fix audit warnings in 7.10.0's dependencies; same major line) with `@prisma/adapter-pg`, `pg`, `dotenv`. Files written by hand (no `prisma init`). `prisma.config.ts` in `server/`; generated client in `server/generated/` (not committed). Do NOT upgrade to Prisma 8 (a release candidate was offered on 2026-11-14) without a new decision. |

Note: D-023 to D-025 were approved by the owner's delegation ("do whatever is best for the project"). Delegation does not cover deployment or paid services (D-007).
| D-026 | Scoring | Scoring rules for all five games in SCORING_RULES.md are approved, including all six open decisions as proposed (2 player Most Likely To allows voting for yourself; 2 player Roast uses 1 to 3 stars; round counts and timers; Impostor has one round per player; a game ends early if too few players stay connected for 60 seconds; Roast blocks slurs, sexual content, threats and personal information but allows mild teasing). Approved by owner delegation; revisit after playtesting. |
| D-027 | Content | The 110 Who's Most Likely To questions (content/en/most-likely-to.json) are approved as drafted, by owner delegation. |
| D-028 | Game engine | Each game is a server module with a common interface (actions in, private views out, timers moved along by a server tick of 4 times a second). Which games can be started is decided by which game modules exist, not by a setting. The question file is read from `content/en/` when the server starts; loading content through the database and admin panel comes later. The testing setting AVAILABLE_GAMES is removed. |
| D-029 | Impostor design | Nobody is told their role. Every player is shown only their own word, and most players share one word while one player holds a related word (Undercover style). The impostor and the crew word are revealed after the vote. If a caught impostor was caught, they get one guess at the crew's word. A round has these steps: read word (10 s), one clue each (30 s each, one word, may not contain your own word), discussion (45 s, or sooner if everyone taps ready), secret vote (20 s), guess (20 s, only if caught), result (10 s). Points are as in SCORING_RULES.md. |
| D-030 | Impostor words | The 100 word pairs in content/en/impostor-words.json are approved as drafted, by owner delegation. |
| D-031 | Moderation | A starter word filter (whole words only) is used for clues and guesses. Its list is short and MUST be replaced or extended with a maintained list and reviewed before the site goes public. |
| D-032 | One program for production | In production the website and the game server run as ONE Node program on ONE address (`server/src/combined.ts`, built with `npm run build:prod`, started with `npm run start:prod`). This is the documented Next.js custom-server pattern with Socket.IO sharing the same HTTP server. It cannot run on Vercel (serverless). Development keeps the two separate programs. In production the browser connects to the page's own address. This resolves D-023: `tsx` stays and becomes a runtime dependency. |
| D-033 | Hosting | Deployed by the owner on Render (free tier) as one program (D-032). Known limits of the free tier: the service sleeps after about 15 minutes without traffic and takes about a minute to wake; it can restart at any time, which ends games in progress. A paid always-on instance removes this. Vercel is not used because the game needs a program that stays running. |
| D-034 | Roast Your Friends | Prompts (content/en/roast-prompts.json, 110) approved by owner delegation. Prompts about a player use the placeholder {name}, filled with a player's nickname, taking turns. Scoring as in SCORING_RULES.md: 3 or more players pick the funniest answer (+2 per vote, +1 to the answer with the most votes, shared on a tie); 2 players rate the other's answer 1 to 3 stars. Answers are anonymous until the reveal and screened by the starter word filter. Players can report an answer; reports are kept in memory for review (admin panel later). |
| D-035 | Impostor mode (supersedes D-009 and D-029) | On the owner's explicit requirement: the crew receive the secret word, and the impostor is told they are the impostor and receives NO word. The earlier related-word mode (impostor gets a similar word, nobody told their role) is dropped. The second word of each pair in impostor-words.json is no longer used. |
| D-036 | Private secret delivery (security requirement) | Secrets (a player's role and word) are never part of any room update or broadcast, never logged, and never stored in the browser. A player gets their own secret only as the direct reply to their own request (`game:secret`). The server decides WHO is asking from the connection itself (never from the request), and re-checks room membership and the round step on EVERY request, so refreshes, reconnects and stale connections never reuse an old answer. The browser keeps the secret only in the memory of the component that asked; Hide and Pass clears it, as does the page going to the background, a 15 second timer and every change of step. The crew word becomes public to everyone only in the round result, after the votes and the impostor's guess are final. This feature is NOT complete until the automated checks and the owner's manual browser checks pass. |
| D-037 | The Fake Answer | The 112 trivia questions (content/en/fake-answer-trivia.json) are approved by owner delegation; the owner should check the ANSWERS for accuracy. Scoring as in SCORING_RULES.md, with ONE change: a fake answer that matches the real answer is NOT refused (the earlier plan). Refusing would let a player find the real answer by trying guesses, so such a fake is quietly set aside and the writer is not told. Identical fakes are merged and every writer is credited. A player never sees their own fake among the options. Reports on fake answers are kept for review like Roast reports. Reporting the real answer (or your own fake) returns the same plain success as any other report but is not recorded, so nobody can find the real answer by reporting each option in turn. |
| D-038 | Draw It Wrong | Each player draws twice (4, 6 or 8 rounds). The artist is offered 3 words from different categories (15 s to choose, a random pick if they run out of time) and draws for 45 s under one of six challenges: free draw, only circles, one color, one line, five lines, eyes closed (the same challenge never comes up twice in a row). The server enforces shapes, colors, line counts, undo and clear; eyes closed is a simulated challenge. Points: first correct guesser +3, second +2, third +1, artist +1 per correct guess. The artist's words are private under D-036 (never in shared updates, served only to the artist on their own request). The drawing is a 1000 by 1000 square sent as small pieces with their own higher rate limit, never as a whole picture; late joiners and the replay fetch the drawing with an authorized request. Wrong guesses are shown to everyone, correct guesses are not. 110 words (content/en/draw-words.json) approved by owner delegation. |

## Proposed: awaiting owner approval

| ID | Proposal | Why |
|---|---|---|
| P-11 | Room protocol (server-authoritative). Client to server: `room:create`, `room:join`, `room:rejoin`, `room:leave`, `room:kick`, `room:selectGame`, `room:start`. Each uses a Socket.IO acknowledgement that returns `{ ok: true, ... }` or `{ ok: false, error }`. Server to client: `room:state` (a sanitized snapshot built separately for each player) and `room:kicked` (sent only to a removed player). Who is acting is taken from the socket they are connected with, never from ids the browser sends. A socket can be in only one room. If a player's chosen color is taken, the server assigns a free one. At most 1,000 rooms exist at once. Starting a game is refused for games that are not yet available. On create or join the server issues a random session token that only that player receives; it is kept in `sessionStorage` for reconnecting. Room codes use `crypto.randomInt` over the shared alphabet and retry on collision. Nicknames are unique per room, case-insensitively. If the host leaves, the longest-present connected player becomes host. In the lobby a disconnected player stays listed as disconnected for 60 seconds, then is removed. Rooms with nobody connected are deleted after 10 minutes. Every socket event is validated with the shared Zod schemas and rate limited. | Gives the website and server one clear contract before the lobby is built. |
| P-12 | Socket layer limits: each connection may send a burst of 30 events then 10 per second; create, join and rejoin are further limited to a burst of 5 then one per 2 seconds per connection, and a burst of 20 then one per 2 seconds per visitor address (to slow down room-code guessing). Messages over 10 KB are rejected (raised when drawing is added). `WEB_ORIGIN` may list several comma-separated website addresses (needed to test from a phone). `TRUST_PROXY` is false by default and must be set to true only behind a trusted proxy such as Railway, otherwise every visitor looks like the same address. | Protects the server from abuse before any screen exists. |
| P-13 | Website room client: one shared socket and one small store outside React (`roomClient`), read with `useSyncExternalStore`. Leaving a room page closes the connection, and the seat is kept on the server for 60 seconds so a refresh or Back button can reconnect. Rejoining with the same token from the same connection is a harmless success. The room page reads its code inside Suspense (Cache Components rule). Phone testing needs no setting: the page connects to port 4000 on whatever address it was opened from. | Keeps connection logic testable and avoids React timing bugs. |

## Open questions

None at this time.


## Multiplayer capacity update (2026-11-27)

- Room and game maximum: 10 players.
- Player palette expanded to ten distinct colors so a full lobby does not repeat colors.
- Impostor games above four players use four rounds and shorter clue turns (20 seconds for 5–6 players; 15 seconds for 7–10 players).
- Draw It Wrong uses one artist round per player at 6+ players, and artist points are capped at 3 per round to preserve the former maximum.
- Voting/reveal timers in Who’s Most Likely To, Roast Your Friends and The Fake Answer scale upward with larger rooms.

- Impostor clue delivery is verbal-only: players speak in person or over their own voice/video call, then the current speaker taps Next Turn. The app stores only completed turn IDs and never accepts clue text.

| D-038 | Multi-impostor mode | Impostor count defaults to 1 for 3–5 players and 2 for 6–10 players. The host may override to 1–3, with 2 available from 6 players and 3 from 8. Each player votes for one suspect; only the unique highest-voted impostor is caught and gets the final guess, while other impostors may survive. All impostors are revealed at round results. |
