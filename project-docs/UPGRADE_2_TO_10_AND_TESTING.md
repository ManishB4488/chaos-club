# CHAOS CLUB: 2–10 player upgrade and testing guide

This project combines the full CHAOS CLUB source with the 2–10 player capacity work,
a ten-player timer and round-count check for all five games, and a real Socket.IO test
using ten clients plus an eleventh rejected client. It retains the multi-impostor mode and host override.

## What changed

- Room capacity is 2–10; the server rejects player 11 with `ROOM_FULL`.
- The lobby and shared types support ten distinct player colours and show the room limit.
- All five existing games remain available, with per-game minimums enforced by the server.
- Timers, round lengths, scoring and larger-room presentation are adjusted in the game modules.
- Impostor automatically uses one impostor for 3–5 players and two for 6–10 players.
  The host can override the count; three impostors are available in sufficiently large rooms.
- Reconnecting players keep their seats; reconnecting does not create an extra seat.
- Added tests cover room capacity, concurrent joins, reconnects, 10-client socket play,
  rematches, and the timers and round counts of all five games in a ten-player room.

## Requirements

- Node.js 22 or newer
- npm (comes with Node.js)
- Docker Desktop only if you need the optional PostgreSQL database

## Install

Open a terminal in the project folder (the folder containing the root `package.json`):

```bash
node --version
npm --version
npm install
```

The Node version should be 22 or newer. `npm install` needs internet access the first
time so it can download dependencies.

## Run locally

The frontend and game server run in separate terminals.

Terminal 1:

```bash
npm run dev:server
```

Terminal 2:

```bash
npm run dev:web
```

Open the local address printed by the web development server (normally
`http://localhost:3000`). Create a room, share its room code with friends, and join
from separate browser windows/devices.

If your local environment requires database configuration, copy `.env.example` to
`.env` and follow the comments in that file. Never publish real database URLs,
secrets, or `.env` files.

## Automated checks

From the project root:

```bash
npm test
npm run typecheck
npm run build:prod
```

Run a focused test file if needed:

```bash
npx vitest run server/tests/tenPlayers.test.ts
npx vitest run server/tests/capacity.test.ts
```

Status (run by the owner on Windows, 2026-11-28): `npm test` (194 server and 40 shared
tests), `npm run typecheck`, `npm run lint --workspace web` and `npm run build:prod` all
pass. Not yet automated: full playthroughs of Who's Most Likely To, Roast, The Fake
Answer and Draw It Wrong at 5 to 10 players. Cover those with the manual checklist below.

## Manual test checklist

1. Create rooms with 2, 3, 4, 5, 6, 7, 8, 9 and 10 players.
2. With ten players connected, try to join with an eleventh browser/device. Confirm
   the join is refused and the room remains at ten.
3. Disconnect one player in a full room. Confirm their seat stays reserved; try an
   eleventh join (it should still be refused). Reconnect with the same browser/session
   and confirm the original player returns to the same seat.
4. Play each of the five games at 2, 4, 6 and 10 players (respect the Impostor
   minimum of 3). Complete every round, verify timers advance, scoring updates,
   results appear, and no game becomes stuck.
5. For Impostor, test automatic count at 3, 5, 6, 8 and 10 players. As host, also
   choose each available override and confirm every player's secret is private.
6. Finish a game, return to the lobby, and start a rematch with the same players.
7. Test host leaving, player leaving, kick, and reconnect during a game.
8. Repeat on desktop and mobile-sized screens.

## Before deployment

Do not deploy until `npm test`, `npm run typecheck`, and `npm run build:prod` pass,
and the manual checklist has been completed. This archive does not change Render
settings or deploy anything. Keep production environment variables and database
credentials private.
