
import { describe, expect, it } from "vitest";
import { createGameFactories } from "../src/games/registry";
import { sampleQuestions, seededRandom } from "./helpers";

const players = Array.from({ length: 10 }, (_, index) => ({
  id: `p${index + 1}`,
  nickname: `Player ${index + 1}`,
  avatar: "cat" as const,
  color: "grape" as const,
}));

function context() {
  let time = 1_000_000;
  return {
    players,
    now: () => time,
    advance: (ms: number) => {
      time += ms;
      return time;
    },
    random: seededRandom(42),
    isConnected: () => true,
    reportContent: () => undefined,
  };
}

const factories = createGameFactories({
  mltQuestions: sampleQuestions(),
  impostorWords: [
    { id: "i1", category: "food", crew: "Pizza", impostor: "Burger" },
    { id: "i2", category: "animals", crew: "Tiger", impostor: "Lion" },
    { id: "i3", category: "places", crew: "Beach", impostor: "Island" },
    { id: "i4", category: "objects", crew: "Spoon", impostor: "Fork" },
  ],
  roastPrompts: [
    { id: "r1", category: "general", text: "Worst superhero name?" },
  ],
  triviaQuestions: [
    {
      id: "f1",
      category: "science",
      question: "Liquid metal?",
      answer: "Mercury",
      alsoAccept: [],
    },
  ],
  drawWords: [
    { id: "d1", category: "animals", word: "Cat" },
    { id: "d2", category: "food", word: "Pizza" },
    { id: "d3", category: "objects", word: "Lamp" },
  ],
});

describe("ten-player game configuration", () => {
  it("creates all five games with ten participants", () => {
    const ctx = context();

    for (const id of [
      "most-likely-to",
      "impostor",
      "roast",
      "fake-answer",
      "draw-it-wrong",
    ] as const) {
      const game = factories[id]?.(ctx);

      expect(game, `${id} factory`).toBeDefined();
      expect(game?.viewFor("p1").participants).toHaveLength(10);
    }
  });

  it("scales vote, reveal and clue time for ten-player rooms", () => {
    // Most Likely To
    const mltContext = context();
    const mlt = factories["most-likely-to"]!(mltContext);

    expect(mlt.viewFor("p1").stepDurationMs).toBe(32_000);

    // Impostor
    const impostorContext = context();
    const impostor = factories.impostor!(impostorContext);

    expect(impostor.viewFor("p1").totalRounds).toBe(4);

    impostor.tick(impostorContext.advance(10_000));

    expect(impostor.viewFor("p1").stepDurationMs).toBe(15_000);

    // Roast Your Friends
    const roastContext = context();
    const roast = factories.roast!(roastContext);

    // Submit answers from all ten players.
    for (const player of players) {
      const result = roast.handleAction(player.id, {
        type: "submit",
        text: `Funny answer from ${player.nickname}`,
      });

      expect(result.ok).toBe(true);
    }

    // All answers are submitted, so voting begins immediately.
    expect(roast.viewFor("p1").step).toBe("voting");
    expect(roast.viewFor("p1").stepDurationMs).toBe(38_000);

    // After voting ends, the reveal phase should last 19 seconds.
    roast.tick(roastContext.advance(38_000));

    expect(roast.viewFor("p1").step).toBe("reveal");
    expect(roast.viewFor("p1").stepDurationMs).toBe(19_000);

    // The Fake Answer
    const fakeContext = context();
    const fake = factories["fake-answer"]!(fakeContext);

    fake.tick(fakeContext.advance(45_000));

    expect(fake.viewFor("p1").stepDurationMs).toBe(37_000);

    // Draw It Wrong
    const draw = factories["draw-it-wrong"]!(context());

    expect(draw.viewFor("p1").totalRounds).toBe(10);
  });
});
