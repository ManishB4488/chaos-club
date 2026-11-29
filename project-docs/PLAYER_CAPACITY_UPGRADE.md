# CHAOS CLUB — 2–10 Player Upgrade

Implementation prepared from the uploaded `chaos-club-main.zip` on 2026-11-27.

## Capacity and lobby

- Shared room limit and all five game maxima are 10. The Impostor minimum remains 3; other games remain 2.
- The server rejects a join once ten seats are occupied. The existing join check and seat insertion run synchronously in the same server event-loop operation.
- Ten player colors are available and the server assigns a free color if a requested color is already in use.
- The lobby uses a responsive player grid, smaller avatars for rooms above six players, a full-room indicator and host guidance.
- Homepage, How it Works and About copy now describe 2–10 players.

## Large-room game pacing

The original pacing is retained through four players. Above four players:

| Game | Adjustment |
|---|---|
| Who's Most Likely To? | Voting gains 2 seconds per additional player; reveal gains 1 second per additional player. |
| Impostor Word Game | Four rounds maximum; 20-second clue turns for 5–6 players and 15-second turns for 7–10; voting gains 2 seconds and results gain 1.5 seconds per additional player. |
| Roast Your Friends | Voting gains 3 seconds and reveal gains 1.5 seconds per additional player. |
| The Fake Answer | Choosing gains 2 seconds and reveal gains 1 second per additional player. |
| Draw It Wrong | Two artist turns each for 2–5 players; one artist turn each for 6–10 players. Artist score is capped at 3 points per round, preserving the former maximum at four players. Reveal gains 1 second per additional player. |

## Impostor requirements preserved from the earlier product brief

- Clues are verbal only. The current speaker taps Next Turn after speaking; no clue text input or clue text is sent to the server.
- The shared game state records completed speaker IDs only.
- Private secret reveal remains a separate server-authorized request for the requesting player. Late responses are discarded after Hide & Pass, a step change/unmount, or the page being backgrounded.

## Tests added or updated

- Ten-player room and distinct color test; eleventh player rejected.
- Competing joins for the final seat; only one can take it.
- Full-room disconnect/reconnect keeps the original player's seat.
- Ten-player game construction tests for all five game engines.
- Ten-player pacing tests for vote/clue/choosing timers and round counts.
- Existing Impostor tests updated for verbal-only clue turns.

## Verification status

TypeScript/TSX syntax transpilation completed successfully for all 140 source and test files.

Full dependency installation could not complete in this environment because npm registry DNS lookup failed (`EAI_AGAIN`). Therefore automated tests, full TypeScript typecheck, lint and production build have **not** been run. Do not deploy this ZIP until those commands pass in an environment with npm registry access and the project has been tested in real browser sessions at 2, 4, 5, 6 and 10 players.

## Existing availability flags

The existing homepage still marks Roast Your Friends, The Fake Answer and Draw It Wrong as Coming soon. Those flags were intentionally left unchanged because the original project progress notes say those screens still need owner verification. This capacity update does not silently switch those games on.


## Impostor multi-impostor mode

- Automatic impostor count: 1 for 3–5 players; 2 for 6–10 players.
- Host can override to 1, 2, or 3; 2 is available from 6 players and 3 from 8 players.
- All impostors receive only their own private impostor role and never receive the crew word.
- Each player casts one secret vote for one suspect. The uniquely highest-voted suspect is caught if they are an impostor; other impostors may escape that round.
- Only the caught impostor gets the final word guess. Other impostors earn survival points if they are not caught.
- The full impostor team is revealed in the round result.
