# CHAOS CLUB

**Less serious. More chaos.**

Real-time multiplayer party games for 2 to 10 friends. Create a private room, share the 6-letter code or the invite link, and play together in the browser. No sign-up needed.

## The games

- **Who's Most Likely To?** Everyone secretly votes for the friend who fits each question.
- **Impostor Word Game.** Most players get a secret word. The impostor does not. Give clues out loud, then vote.
- **Roast Your Friends.** Write the funniest answer to a prompt, then vote for the best one.
- **The Fake Answer.** Invent a believable wrong answer to a strange trivia question, then spot the real one.
- **Draw It Wrong.** Draw under a silly challenge while your friends guess.

## How it is built

- `web/` is the website (Next.js, React, TypeScript, Tailwind).
- `server/` is the game server (Node.js and Socket.IO). It is the authority: it checks every move and keeps secret words and roles private.
- `shared/` holds the message formats both sides agree on.
- `content/` holds the questions, words and prompts.
- `project-docs/` holds decisions, scoring rules and progress notes. Start with `DECISIONS.md` and `PROGRESS.md`.

## Run it on your computer

You need Node.js 22 or newer.

1. Install the packages: `npm install`
2. Copy `.env.example` to `.env` (Windows: `copy .env.example .env`). Never commit `.env`.
3. If a check complains about Prisma, run: `npx prisma generate --schema server/prisma/schema.prisma`
4. In one terminal run `npm run dev:server`, and in a second terminal run `npm run dev:web`.
5. Open http://localhost:3000, create a room, and join it from other browser windows.

The PostgreSQL database is optional. Rooms live in memory for now.

## Check that everything works

- `npm test` runs the automated tests.
- `npm run typecheck` checks the server and shared code.
- `npm run lint --workspace web` checks the website code.
- `npm run build:prod` builds the website.

## Production

In production the website and the game server run as one Node program: `npm run build:prod`, then `npm run start:prod`. See `DECISIONS.md` (D-032 and D-033) for why, and for the hosting choice.
