import { describe, expect, it } from "vitest";
import {
  GAME_IDS,
  GAME_PLAYER_LIMITS,
  PLAYER_COLORS,
  ROOM_ERROR_MESSAGES,
  ROOM_MAX_PLAYERS,
  ROOM_MIN_PLAYERS,
} from "../src";

describe("room capacity", () => {
  it("is 2 to 10 players", () => {
    expect(ROOM_MIN_PLAYERS).toBe(2);
    expect(ROOM_MAX_PLAYERS).toBe(10);
  });

  it("lets every game take a full room, and keeps each game's own minimum", () => {
    for (const id of GAME_IDS) {
      expect(GAME_PLAYER_LIMITS[id].max).toBe(ROOM_MAX_PLAYERS);
      expect(GAME_PLAYER_LIMITS[id].min).toBeGreaterThanOrEqual(ROOM_MIN_PLAYERS);
    }
    expect(GAME_PLAYER_LIMITS.impostor.min).toBe(3);
  });

  it("has a different color for every seat", () => {
    expect(new Set(PLAYER_COLORS).size).toBe(PLAYER_COLORS.length);
    expect(PLAYER_COLORS.length).toBeGreaterThanOrEqual(ROOM_MAX_PLAYERS);
  });

  it("tells a rejected player, in plain words, how many a room holds", () => {
    expect(ROOM_ERROR_MESSAGES.ROOM_FULL).toContain("10");
  });
});
