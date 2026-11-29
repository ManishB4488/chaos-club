"use client";

import { useState } from "react";
import type { ImpostorAction, ImpostorView, RoomView } from "@chaos/shared";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

type SendAction = (action: ImpostorAction) => Promise<string | null>;

/** Which players have completed their verbal clue turn. No clue text is stored. */
export function ClueList({ game, selfId }: { game: ImpostorView; selfId: string }) {
  const byId = new Map(game.participants.map((player) => [player.id, player]));
  const completedIds = new Set(game.clues.map((clue) => clue.playerId));
  const currentIndex = game.currentSpeakerId
    ? game.clueOrder.indexOf(game.currentSpeakerId)
    : game.clueOrder.length;

  if (game.clueOrder.length === 0) return null;
  return (
    <Card padding="md" className="flex flex-col gap-3">
      <h3 className="font-display text-xl font-semibold">Clue turns</h3>
      <ol className="flex flex-col gap-3">
        {game.clueOrder.map((id, index) => {
          const player = byId.get(id);
          if (!player) return null;
          const completed = completedIds.has(id);
          const speaking = id === game.currentSpeakerId;
          const skipped = !completed && !speaking && index < currentIndex;
          return (
            <li key={id} className="flex items-center gap-3">
              <Avatar avatar={player.avatar} color={player.color} label={player.nickname} size="sm" />
              <span className="min-w-0 flex-1 truncate font-semibold">
                {player.nickname}
                {id === selfId ? " (you)" : ""}
              </span>
              {completed ? (
                <Badge tone="sunny">Done</Badge>
              ) : speaking ? (
                <Badge tone="volt">Speaking now</Badge>
              ) : skipped ? (
                <Badge>Skipped</Badge>
              ) : (
                <Badge>Waiting</Badge>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export function CluesView({
  room,
  game,
  onSend,
}: {
  room: RoomView;
  game: ImpostorView;
  onSend: SendAction;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isMyTurn = game.currentSpeakerId === room.selfId;
  const speaker = game.participants.find((player) => player.id === game.currentSpeakerId);

  async function nextTurn() {
    if (busy || !isMyTurn) return;
    setBusy(true);
    setError(null);
    const message = await onSend({ type: "next-turn" });
    setBusy(false);
    if (message) setError(message);
  }

  return (
    <div className="flex flex-col gap-6">
      <Card accent={isMyTurn ? "sunny" : undefined} padding="lg" className="flex flex-col gap-4">
        {isMyTurn ? (
          <div className="flex flex-col gap-4">
            <h2 className="font-display text-2xl font-bold">Your turn: give one clue</h2>
            <p className="text-ink-soft">Say one clue out loud to your friends or on your voice/video call. Do not type it here. When you have finished speaking, tap Next Turn.</p>
            {error && (
              <p role="alert" className="font-semibold text-bubblegum">
                {error}
              </p>
            )}
            <Button size="lg" fullWidth loading={busy} onClick={nextTurn}>
              Next Turn
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="font-display text-2xl font-bold">
              {speaker?.nickname ?? "The next player"} is giving a clue.
            </p>
            <p className="text-ink-soft">Listen to the clue out loud. Clues are not typed or recorded in the game.</p>
          </div>
        )}
      </Card>
      <ClueList game={game} selfId={room.selfId} />
    </div>
  );
}

export function DiscussionView({
  room,
  game,
  onSend,
}: {
  room: RoomView;
  game: ImpostorView;
  onSend: SendAction;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const iAmReady = game.readyIds.includes(room.selfId);

  async function ready() {
    setBusy(true);
    setError(null);
    const message = await onSend({ type: "ready" });
    setBusy(false);
    if (message) setError(message);
  }

  return (
    <div className="flex flex-col gap-6">
      <ClueList game={game} selfId={room.selfId} />
      <Card padding="lg" className="flex flex-col gap-4">
        <h2 className="font-display text-3xl font-bold">Who is the odd one out?</h2>
        <p className="text-lg text-ink-soft">
          Talk it over out loud. Whose clues do not fit? When you are ready, move on to the secret vote.
        </p>
        <Button size="lg" fullWidth disabled={iAmReady} loading={busy} onClick={ready}>
          {iAmReady ? "Waiting for the others" : "I am ready to vote"}
        </Button>
        {error && (
          <p role="alert" className="font-semibold text-bubblegum">
            {error}
          </p>
        )}
        <p role="status" className="text-ink-soft">
          {game.readyIds.length} of {game.participants.length} ready
        </p>
      </Card>
    </div>
  );
}
