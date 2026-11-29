"use client";

import { Brush, Circle, Eraser, Trash2, Undo2 } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import {
  DRAW_CANVAS_SIZE,
  DRAW_COLORS,
  DRAW_MAX_POINTS_PER_CHUNK,
  DRAW_SIZES,
  type DrawColor,
  type DrawItWrongAction,
  type DrawRules,
  type DrawSize,
  type DrawingSnapshot,
} from "@chaos/shared";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { DrawingStore } from "@/lib/drawingStore";
import type { DrawingResult } from "@/lib/roomClient";
import { useLiveDrawing } from "@/lib/useLiveDrawing";
import { CanvasSurface } from "./CanvasSurface";

type Tool = "brush" | "circle" | "eraser";
type Point = [number, number];

type ActiveStroke =
  | {
      kind: "path";
      pointerId: number;
      id: number;
      color: DrawColor;
      size: DrawSize;
      buffer: Point[];
      last: Point;
      timer: ReturnType<typeof setTimeout> | null;
    }
  | { kind: "circle"; pointerId: number; id: number; color: DrawColor; size: DrawSize; cx: number; cy: number; r: number };

const FLUSH_MS = 60;
const FLUSH_POINTS = 24;
const MIN_POINT_GAP = 3;
/** A finger must move this far before it starts a line, so a resting thumb or a tap never uses up a line. */
const TOUCH_START_DISTANCE = 8;
/** Challenges with this many lines or fewer count every line, so a tap does not leave a dot there. */
const LIMITED_LINES = 5;

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function toPoint(event: ReactPointerEvent<HTMLCanvasElement>): Point {
  const rect = event.currentTarget.getBoundingClientRect();
  return [
    clamp(Math.round(((event.clientX - rect.left) / rect.width) * DRAW_CANVAS_SIZE), 0, DRAW_CANVAS_SIZE),
    clamp(Math.round(((event.clientY - rect.top) / rect.height) * DRAW_CANVAS_SIZE), 0, DRAW_CANVAS_SIZE),
  ];
}

/** The artist's canvas and tools. Draws locally at once, and sends small pieces of each line to the server. */
export function ArtistPad({
  rules,
  store,
  onMove,
  load,
}: {
  rules: DrawRules;
  store: DrawingStore;
  onMove: (action: DrawItWrongAction) => Promise<string | null>;
  load: (round?: number) => Promise<DrawingResult>;
}) {
  const hasBrush = rules.allowedKinds.includes("path");
  const hasCircle = rules.allowedKinds.includes("circle");
  const canErase = hasBrush && rules.allowedColors.includes("#ffffff");
  // Only the colors this challenge allows are shown, so nothing looks broken or greyed out.
  const palette = DRAW_COLORS.filter((color) => color !== "#ffffff" && rules.allowedColors.includes(color));

  const [tool, setTool] = useState<Tool>(hasBrush ? "brush" : "circle");
  const [color, setColor] = useState<DrawColor>(rules.allowedColors.find((c) => c !== "#ffffff") ?? "#111111");
  const [size, setSize] = useState<DrawSize>(10);
  const [error, setError] = useState<string | null>(null);

  const nextId = useRef(1);
  const active = useRef<ActiveStroke | null>(null);
  /** Fingers that are down but have not started a line yet: a tap, or a thumb holding the phone. */
  const touches = useRef(new Map<number, Point>());
  const strokeCount = useSyncExternalStore(store.subscribe, () => store.count(), () => 0);

  const resync = useLiveDrawing(store, load, {
    live: false,
    onLoaded: (snapshot: DrawingSnapshot) => {
      nextId.current = Math.max(nextId.current, snapshot.nextStrokeId);
    },
  });

  useEffect(() => {
    store.setBlank(rules.hideCanvasFromArtist);
  }, [store, rules.hideCanvasFromArtist]);

  /** Sends one move. If the server refuses it, show why and fetch the true drawing again. */
  function send(action: DrawItWrongAction) {
    void onMove(action).then((message) => {
      if (message) {
        setError(message);
        void resync();
      }
    });
  }

  function flush(stroke: Extract<ActiveStroke, { kind: "path" }>, finished: boolean) {
    if (stroke.timer) clearTimeout(stroke.timer);
    stroke.timer = null;
    let points = stroke.buffer.splice(0, DRAW_MAX_POINTS_PER_CHUNK);
    if (points.length === 0) {
      if (!finished) return;
      points = [stroke.last];
    }
    send({ type: "stroke", id: stroke.id, color: stroke.color, size: stroke.size, points, done: finished && stroke.buffer.length === 0 });
    if (stroke.buffer.length > 0) flush(stroke, finished);
  }

  /** Starts a line (or a circle) at `start`, using the finger that made `event`. Returns null if no lines are left. */
  function beginStroke(event: ReactPointerEvent<HTMLCanvasElement>, start: Point): ActiveStroke | null {
    if (store.count() >= rules.maxStrokes) {
      setError("You have no lines left.");
      return null;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const id = nextId.current++;

    if (tool === "circle") {
      const circle: ActiveStroke = { kind: "circle", pointerId: event.pointerId, id, color, size, cx: start[0], cy: start[1], r: 1 };
      active.current = circle;
      store.addStroke({ id, kind: "circle", color, size, cx: start[0], cy: start[1], r: 1, done: true });
      return circle;
    }
    const strokeColor: DrawColor = tool === "eraser" ? "#ffffff" : color;
    const stroke: ActiveStroke = {
      kind: "path",
      pointerId: event.pointerId,
      id,
      color: strokeColor,
      size,
      buffer: [],
      last: start,
      timer: null,
    };
    active.current = stroke;
    store.addStroke({ id, kind: "path", color: strokeColor, size, points: [start], done: false });
    send({ type: "stroke", id, color: strokeColor, size, points: [start], done: false });
    return stroke;
  }

  function handleDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    // Another finger is already drawing: extra touches (a thumb, a palm) are ignored.
    if (active.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    setError(null);
    const point = toPoint(event);
    if (event.pointerType === "touch") {
      // Wait until this finger actually moves, so a resting thumb or a tap does not start a line.
      touches.current.set(event.pointerId, point);
      return;
    }
    beginStroke(event, point);
  }

  function handleMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    let stroke = active.current;
    if (stroke && stroke.pointerId !== event.pointerId) return; // a different finger: ignore it
    const point = toPoint(event);

    if (!stroke) {
      const start = touches.current.get(event.pointerId);
      if (!start || Math.hypot(point[0] - start[0], point[1] - start[1]) < TOUCH_START_DISTANCE) return;
      touches.current.delete(event.pointerId);
      stroke = beginStroke(event, start);
      if (!stroke) return;
    }

    if (stroke.kind === "circle") {
      const r = clamp(Math.round(Math.hypot(point[0] - stroke.cx, point[1] - stroke.cy)), 1, DRAW_CANVAS_SIZE / 2);
      stroke.r = r;
      store.setCircleRadius(stroke.id, r);
      return;
    }
    const line = stroke; // a fixed name for the closure below
    if (Math.hypot(point[0] - line.last[0], point[1] - line.last[1]) < MIN_POINT_GAP) return;
    line.last = point;
    line.buffer.push(point);
    store.appendPoints(line.id, [point], false);
    if (line.buffer.length >= FLUSH_POINTS) flush(line, false);
    else if (!line.timer) line.timer = setTimeout(() => flush(line, false), FLUSH_MS);
  }

  function handleUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    const stroke = active.current;

    if (stroke && stroke.pointerId === event.pointerId) {
      active.current = null;
      if (stroke.kind === "circle") {
        send({ type: "circle", id: stroke.id, color: stroke.color, size: stroke.size, cx: stroke.cx, cy: stroke.cy, r: stroke.r });
      } else {
        store.appendPoints(stroke.id, [], true);
        flush(stroke, true);
      }
    } else if (!stroke) {
      // A tap that never became a line. In free drawing it leaves a dot. In the limited challenges it does nothing.
      const start = touches.current.get(event.pointerId);
      const canDot =
        start !== undefined &&
        event.type === "pointerup" &&
        tool !== "circle" &&
        rules.maxStrokes > LIMITED_LINES &&
        store.count() < rules.maxStrokes;
      if (start && canDot) {
        const dotColor: DrawColor = tool === "eraser" ? "#ffffff" : color;
        const id = nextId.current++;
        store.addStroke({ id, kind: "path", color: dotColor, size, points: [start], done: true });
        send({ type: "stroke", id, color: dotColor, size, points: [start], done: true });
      }
    }
    touches.current.delete(event.pointerId);
  }

  function undo() {
    setError(null);
    if (store.popLast()) send({ type: "undo" });
  }

  function clear() {
    setError(null);
    store.clear();
    send({ type: "clear" });
  }

  const linesLeft = Math.max(0, rules.maxStrokes - strokeCount);
  const limited = rules.maxStrokes <= LIMITED_LINES;

  return (
    <div className="flex flex-col gap-4">
      {/* The challenge, kept next to the drawing so it is still in view when the page has scrolled. */}
      <p className="rounded-2xl bg-night-800 px-4 py-3 text-sm">
        <span className="font-semibold text-sunny">{rules.title}.</span> {rules.description}
      </p>

      <CanvasSurface
        store={store}
        label="Your drawing"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
      />

      {rules.hideCanvasFromArtist && (
        <p className="text-center font-semibold text-sunny">
          Eyes closed! You cannot see your drawing, but everyone else can.
        </p>
      )}
      {limited && (
        <div role="status" className="text-center">
          <p className="font-display text-xl font-semibold">
            Lines left: {linesLeft} of {rules.maxStrokes}
          </p>
          <p className="text-sm text-ink-soft">
            {linesLeft === 0
              ? "All your lines are used. Now your friends guess!"
              : "Drag to draw. A tap does not use up a line."}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {hasBrush && (
          <Button size="sm" variant={tool === "brush" ? "primary" : "secondary"} aria-pressed={tool === "brush"} onClick={() => setTool("brush")}>
            <Brush aria-hidden className="size-4" />
            Brush
          </Button>
        )}
        {hasCircle && (
          <Button size="sm" variant={tool === "circle" ? "primary" : "secondary"} aria-pressed={tool === "circle"} onClick={() => setTool("circle")}>
            <Circle aria-hidden className="size-4" />
            Circle
          </Button>
        )}
        {canErase && (
          <Button size="sm" variant={tool === "eraser" ? "primary" : "secondary"} aria-pressed={tool === "eraser"} onClick={() => setTool("eraser")}>
            <Eraser aria-hidden className="size-4" />
            Eraser
          </Button>
        )}
        {(rules.canUndo || rules.canClear) && (
          <span className="ml-auto flex gap-2">
            {rules.canUndo && (
              <Button size="sm" variant="secondary" disabled={strokeCount === 0} onClick={undo}>
                <Undo2 aria-hidden className="size-4" />
                Undo
              </Button>
            )}
            {rules.canClear && (
              <Button size="sm" variant="danger" disabled={strokeCount === 0} onClick={clear}>
                <Trash2 aria-hidden className="size-4" />
                Clear
              </Button>
            )}
          </span>
        )}
      </div>
      {hasCircle && tool === "circle" && (
        <p className="text-sm text-ink-soft">Press where the middle should be, then drag outwards to size the circle.</p>
      )}

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Colors">
        {palette.map((swatch) => (
          <button
            key={swatch}
            type="button"
            aria-label={`Color ${swatch}`}
            aria-pressed={color === swatch}
            onClick={() => setColor(swatch)}
            style={{ backgroundColor: swatch }}
            className={cn(
              "size-11 rounded-full ring-4 ring-transparent transition",
              color === swatch && tool !== "eraser" && "ring-white",
            )}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Brush size">
        {DRAW_SIZES.map((option) => (
          <button
            key={option}
            type="button"
            aria-label={`Brush size ${option}`}
            aria-pressed={size === option}
            onClick={() => setSize(option)}
            className={cn(
              "flex size-11 items-center justify-center rounded-full border-2 border-white/15 bg-night-800",
              size === option && "border-sunny",
            )}
          >
            <span className="rounded-full bg-ink" style={{ width: option + 4, height: option + 4 }} />
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="font-semibold text-bubblegum">
          {error}
        </p>
      )}
    </div>
  );
}
