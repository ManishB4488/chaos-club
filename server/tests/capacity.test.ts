import { describe, expect, it } from "vitest";
import {
  GAME_IDS,
  GAME_PLAYER_LIMITS,
  ROOM_ERROR_MESSAGES,
  ROOM_MAX_PLAYERS,
  type GameId,
  type RoomErrorCode,
} from "@chaos/shared";
import { createGameFactories } from "../src/games/registry";
import { RoomManager, type RoomManagerOptions } from "../src/rooms/RoomManager";
import type { PlayerProfile, Result } from "../src/rooms/types";
import { sampleQuestions } from "./helpers";

function profile(nickname: string): PlayerProfile {
  // Everyone asks for the same color and avatar, to prove the server hands out different colors.
  return { nickname, avatar: "cat", color: "grape" };
}

function expectError(result: Result<unknown>, error: RoomErrorCode): void {
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error).toBe(error);
}

function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`Expected success but got ${result.error}`);
  return result.value;
}

function makeManager(options: RoomManagerOptions = {}) {
  let time = 1_000_000;
  let idCounter = 0;
  let tokenCounter = 0;
  const manager = new RoomManager({
    now: () => time,
    generateId: () => `player-${++idCounter}`,
    generateToken: () => `token-${++tokenCounter}-xxxxxxxxxxxxxxxxxxxx`,
    ...options,
  });
  return {
    manager,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

/** The host is socket s1; everyone else joins as s2, s3, and so on. */
function fillRoom(manager: RoomManager, count: number) {
  const created = unwrap(manager.createRoom(profile("Player1"), "s1"));
  const ids = [created.playerId];
  const tokens = [created.sessionToken];
  for (let n = 2; n <= count; n++) {
    const joined = unwrap(manager.joinRoom(created.code, profile(`Player${n}`), `s${n}`));
    ids.push(joined.playerId);
    tokens.push(joined.sessionToken);
  }
  return { code: created.code, ids, tokens };
}

describe("a room holds 2 to 10 players", () => {
  it("takes every size from 2 to 10, and tells everyone the maximum", () => {
    for (let count = 2; count <= ROOM_MAX_PLAYERS; count++) {
      const { manager } = makeManager();
      const { code, ids } = fillRoom(manager, count);
      const view = manager.viewFor(code, ids[0] ?? "");
      expect(view?.players).toHaveLength(count);
      expect(view?.maxPlayers).toBe(10);
    }
  });

  it("refuses the 11th player with a friendly message, and the room stays at 10", () => {
    const { manager } = makeManager();
    const { code, ids } = fillRoom(manager, 10);
    const eleventh = manager.joinRoom(code, profile("Player11"), "s11");
    expectError(eleventh, "ROOM_FULL");
    expect(ROOM_ERROR_MESSAGES.ROOM_FULL).toContain("10");
    expect(manager.viewFor(code, ids[0] ?? "")?.players).toHaveLength(10);
    // Trying again, or with other names, changes nothing.
    expectError(manager.joinRoom(code, profile("Another"), "s12"), "ROOM_FULL");
    expect(manager.viewFor(code, ids[0] ?? "")?.players).toHaveLength(10);
  });

  it("gives all 10 players their own id and their own color, even if they all ask for the same one", () => {
    const { manager } = makeManager();
    const { code, ids } = fillRoom(manager, 10);
    expect(new Set(ids).size).toBe(10);
    const players = manager.viewFor(code, ids[0] ?? "")?.players ?? [];
    expect(new Set(players.map((p) => p.color)).size).toBe(10);
    expect(new Set(players.map((p) => p.nickname.toLowerCase())).size).toBe(10);
  });

  it("lets only one of two players who race for the last seat take it", () => {
    const { manager } = makeManager();
    const { code, ids } = fillRoom(manager, 9);
    const first = manager.joinRoom(code, profile("RacerOne"), "s10");
    const second = manager.joinRoom(code, profile("RacerTwo"), "s11");
    expect(first.ok).toBe(true);
    expectError(second, "ROOM_FULL");
    expect(manager.viewFor(code, ids[0] ?? "")?.players).toHaveLength(10);
  });

  it("does not let one nickname, or one connection, take a second seat", () => {
    const { manager } = makeManager();
    const { code } = fillRoom(manager, 6);
    expectError(manager.joinRoom(code, profile("PLAYER3"), "s20"), "NICKNAME_TAKEN");
    expectError(manager.joinRoom(code, profile("Brand New"), "s3"), "ALREADY_IN_ROOM");
  });

  it("keeps a dropped player's seat, so reconnecting never creates an eleventh player", () => {
    const { manager } = makeManager();
    const { code, ids, tokens } = fillRoom(manager, 10);
    manager.disconnect("s5");

    // While they are away their seat is still theirs.
    expectError(manager.joinRoom(code, profile("Newcomer"), "s11"), "ROOM_FULL");
    expect(manager.viewFor(code, ids[0] ?? "")?.players).toHaveLength(10);

    const back = unwrap(manager.rejoinRoom(code, tokens[4] ?? "", "s15"));
    expect(back.playerId).toBe(ids[4]);
    const players = manager.viewFor(code, ids[0] ?? "")?.players ?? [];
    expect(players).toHaveLength(10);
    expect(players.every((p) => p.connected)).toBe(true);
    expectError(manager.joinRoom(code, profile("Newcomer"), "s16"), "ROOM_FULL");
  });

  it("frees a seat when someone leaves or is removed", () => {
    const { manager } = makeManager();
    const { code, ids } = fillRoom(manager, 10);
    unwrap(manager.leave("s7"));
    expect(unwrap(manager.joinRoom(code, profile("Replacement"), "s30")).code).toBe(code);
    expect(manager.viewFor(code, ids[0] ?? "")?.players).toHaveLength(10);

    unwrap(manager.kick("s1", ids[1] ?? ""));
    expect(manager.viewFor(code, ids[0] ?? "")?.players).toHaveLength(9);
  });

  it("will not start a game with too few players, but starts every game at its minimum and with a full room", () => {
    const available = [...GAME_IDS] as GameId[];
    for (const game of GAME_IDS) {
      const { min } = GAME_PLAYER_LIMITS[game];
      for (const count of [min, ROOM_MAX_PLAYERS]) {
        const { manager } = makeManager({ availableGames: available });
        fillRoom(manager, count);
        unwrap(manager.selectGame("s1", game));
        const started = unwrap(manager.start("s1"));
        expect(started.countdownEndsAt).toBeGreaterThan(0);
      }
      if (min > 2) {
        const { manager } = makeManager({ availableGames: available });
        fillRoom(manager, min - 1);
        unwrap(manager.selectGame("s1", game));
        expectError(manager.start("s1"), "NOT_ENOUGH_PLAYERS");
      }
    }
  });
});

describe("a full room can play a rematch", () => {
  it("plays Who's Most Likely To with 10 players, goes back to the lobby, and starts again", () => {
    const { manager, advance } = makeManager({
      gameFactories: createGameFactories({
        mltQuestions: sampleQuestions(),
        mltConfig: { rounds: 1, voteMs: 10_000, revealMs: 500 },
      }),
    });
    const { code, ids } = fillRoom(manager, 10);

    for (let match = 1; match <= 2; match++) {
      if (match === 1) unwrap(manager.selectGame("s1", "most-likely-to"));
      unwrap(manager.start("s1"));
      manager.completeCountdown(code);
      expect(manager.viewFor(code, ids[0] ?? "")?.game?.step).toBe("voting");

      // Everybody votes for the next player along.
      ids.forEach((_, index) => {
        unwrap(
          manager.gameAction(`s${index + 1}`, "most-likely-to", {
            type: "vote",
            targetId: ids[(index + 1) % ids.length],
          }),
        );
      });
      expect(manager.viewFor(code, ids[0] ?? "")?.game?.step).toBe("reveal");
      advance(500);
      manager.tick();
      const finished = manager.viewFor(code, ids[0] ?? "")?.game;
      expect(finished?.step).toBe("finished");
      expect(finished?.results?.ranking).toHaveLength(10);

      unwrap(manager.returnToLobby("s1"));
      const lobby = manager.viewFor(code, ids[0] ?? "");
      expect(lobby?.phase).toBe("lobby");
      expect(lobby?.players).toHaveLength(10);
    }
  });
});
