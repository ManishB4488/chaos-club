import { afterEach, describe, expect, it } from "vitest";
import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  type Ack,
  type JoinedPayload,
  type RoomView,
} from "@chaos/shared";
import { createGameFactories } from "../src/games/registry";
import { RoomManager } from "../src/rooms/RoomManager";
import { sampleQuestions } from "./helpers";
import { connectClient, mustJoin, profile, runCleanups, send, startServer, waitFor } from "./socketHelpers";

type JoinedAck = Ack<JoinedPayload>;

afterEach(runCleanups);

async function tenClients() {
  const manager = new RoomManager({
    countdownMs: 100,
    gameFactories: createGameFactories({
      mltQuestions: sampleQuestions(),
      mltConfig: { rounds: 1, voteMs: 10_000, revealMs: 150 },
    }),
  });
  const { url } = await startServer({ manager, tickIntervalMs: 20 });
  // Eleven separate connections: ten take seats, the eleventh is the one who must be turned away.
  const clients = await Promise.all(Array.from({ length: 11 }, () => connectClient(url)));
  const host = mustJoin(await send<JoinedAck>(clients[0]!, CLIENT_EVENTS.createRoom, profile("Host")));
  // Nine players join at the same moment.
  const guestAcks = await Promise.all(
    clients.slice(1, 10).map((client, index) =>
      send<JoinedAck>(client, CLIENT_EVENTS.joinRoom, { ...profile(`Guest${index + 1}`, "volt"), code: host.code }),
    ),
  );
  const guests = guestAcks.map(mustJoin);
  return { url, clients, host, guests, ids: [host.playerId, ...guests.map((g) => g.playerId)] };
}

describe("ten real connections in one room", () => {
  it("seats ten players who join at once, turns the eleventh away, and plays a whole game and a rematch", async () => {
    const { clients, host, ids } = await tenClients();
    const seated = clients.slice(0, 10);

    expect(new Set(ids).size).toBe(10);
    const rejected = await send<JoinedAck>(clients[10]!, CLIENT_EVENTS.joinRoom, {
      ...profile("Eleven"),
      code: host.code,
    });
    expect(rejected).toMatchObject({ ok: false, error: "ROOM_FULL" });
    expect(!rejected.ok && rejected.message).toContain("10");

    expect(await send<Ack>(clients[0]!, CLIENT_EVENTS.selectGame, { gameId: "most-likely-to" })).toMatchObject({
      ok: true,
    });

    for (let match = 1; match <= 2; match++) {
      const allVoting = Promise.all(
        seated.map((client) =>
          waitFor<RoomView>(client, SERVER_EVENTS.roomState, (v) => v.game?.step === "voting", 3_000),
        ),
      );
      expect((await send<Ack>(clients[0]!, CLIENT_EVENTS.startGame)).ok).toBe(true);
      const views = await allVoting;
      expect(views[0]?.players).toHaveLength(10);

      const finished = waitFor<RoomView>(clients[0]!, SERVER_EVENTS.roomState, (v) => v.game?.step === "finished", 3_000);
      const acks = await Promise.all(
        seated.map((client, index) =>
          send<Ack>(client, CLIENT_EVENTS.gameAction, {
            gameId: "most-likely-to",
            action: { type: "vote", targetId: ids[(index + 1) % 10] },
          }),
        ),
      );
      expect(acks.every((ack) => ack.ok)).toBe(true);
      const done = await finished;
      expect(done.game?.results?.ranking).toHaveLength(10);

      const backInLobby = waitFor<RoomView>(clients[0]!, SERVER_EVENTS.roomState, (v) => v.phase === "lobby");
      expect(await send<Ack>(clients[0]!, CLIENT_EVENTS.returnToLobby)).toMatchObject({ ok: true });
      expect((await backInLobby).players).toHaveLength(10);
    }
  });

  it("keeps a dropped player's seat in a full room, and a reconnect never adds an eleventh player", async () => {
    const { url, clients, host, guests } = await tenClients();

    const sawOffline = waitFor<RoomView>(clients[0]!, SERVER_EVENTS.roomState, (v) =>
      v.players.some((p) => !p.connected),
    );
    clients[3]!.disconnect();
    await sawOffline;

    // The seat is still theirs, so the newcomer is refused.
    expect(
      await send<JoinedAck>(clients[10]!, CLIENT_EVENTS.joinRoom, { ...profile("Latecomer"), code: host.code }),
    ).toMatchObject({ ok: false, error: "ROOM_FULL" });

    const returning = await connectClient(url);
    const sawBack = waitFor<RoomView>(clients[0]!, SERVER_EVENTS.roomState, (v) => v.players.every((p) => p.connected));
    const restored = mustJoin(
      await send<JoinedAck>(returning, CLIENT_EVENTS.rejoinRoom, {
        code: host.code,
        sessionToken: guests[2]!.sessionToken,
      }),
    );
    expect(restored.playerId).toBe(guests[2]!.playerId);
    expect((await sawBack).players).toHaveLength(10);

    expect(
      await send<JoinedAck>(clients[10]!, CLIENT_EVENTS.joinRoom, { ...profile("Latecomer"), code: host.code }),
    ).toMatchObject({ ok: false, error: "ROOM_FULL" });
  });
});
