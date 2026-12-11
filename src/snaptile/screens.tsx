import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Award, Eye, EyeOff, Hammer, Lightbulb, Lock, Puzzle, RotateCw, Star, Trash2, Undo2, UserRound, Volume2, VolumeX, X } from "lucide-react";
import { BADGES, badgeVisible } from "./badges";
import { FinaleOverlay, useFinale } from "./finale";
import { playTone } from "./audio";
import { deleteCue, setDeleteAnchor, subscribeDelete } from "./delete-anchor";
import { MascotFace } from "./mascot";
import { TrailPreview, TrailScreen } from "./map";
import { zoneFor } from "./zones";
import { orbitLock } from "./orbit";
import { PUZZLES, guideLabel } from "./puzzles";
import { useSnap } from "./store";
import { watchDiagnostics } from "./diagnostics";
import { FreeCoach } from "./coach";
import { loadCloud, watchCloud } from "./cloud";
import { currentNative, isNativeApp, manageSubscription, prepareStatusBar, storePrices, watchNativeTier } from "./native";
import { LEGAL_UPDATED, PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from "./legal";
import { TEST_UNLOCK } from "./test-mode";
import { TILE_COLORS, TILE_HEX, kindKey, pieceLimit, pieceLimitLabel, pieceLocked, puzzleCap, tierName, type Piece, type Tier } from "./tiles";

const TileCanvas = lazy(() => import("./TileCanvas").then((mod) => ({ default: mod.TileCanvas })));

function BadgeArt({ id, earned }: { id: string; earned: boolean }) {
  return <img className={earned ? "snap-badge-art" : "snap-badge-art is-locked"} src={`${import.meta.env.BASE_URL}badges/${id}.jpg?v=3`} alt="" />;
}

function TileGlyph({ kind, size = 36 }: { kind: "square" | "triangle" | "right" | "flat" | "wall" | "roof" | "solid" | "window" | "door" | "arch" | "wheel"; size?: number }) {
  const props = { width: size, height: size, viewBox: "0 0 36 36", "aria-hidden": true as const };
  if (kind === "right") {
    return (
      <svg {...props}>
        <path d="M6 30 30 30 6 6Z" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "triangle") {
    return (
      <svg {...props}>
        <path d="M18 4 33 32H3Z" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "flat") {
    return (
      <svg {...props}>
        <rect x="3" y="13" width="30" height="12" rx="2" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "wall") {
    return (
      <svg {...props}>
        <rect x="11" y="3" width="14" height="30" rx="2" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "roof") {
    return (
      <svg {...props}>
        <path d="M4 22 18 5l14 17" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
        <rect x="8" y="22" width="20" height="9" rx="1.5" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "window") {
    return (
      <svg {...props}>
        <rect x="4" y="4" width="28" height="28" rx="3" fill="currentColor" />
        <rect x="11" y="11" width="14" height="14" rx="1" fill="#efeaff" />
        <path d="M18 11v14M11 18h14" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }
  if (kind === "door") {
    return (
      <svg {...props}>
        <rect x="4" y="4" width="28" height="28" rx="3" fill="currentColor" />
        <path d="M13 32V15h12v17" fill="#efeaff" />
        <circle cx="21" cy="24" r="1.5" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "arch") {
    return (
      <svg {...props}>
        <rect x="4" y="4" width="28" height="28" rx="3" fill="currentColor" />
        <path d="M12 32V18a6 6 0 0 1 12 0v14" fill="#efeaff" />
      </svg>
    );
  }
  if (kind === "wheel") {
    return (
      <svg {...props}>
        <circle cx="18" cy="18" r="12" fill="currentColor" />
        <circle cx="18" cy="18" r="4" fill="#efeaff" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <rect x="5" y="5" width="26" height="26" rx="3" fill="currentColor" />
    </svg>
  );
}

function Onboarding() {
  const name = useSnap((s) => s.name);
  const setName = useSnap((s) => s.setName);
  const finish = useSnap((s) => s.finishOnboarding);
  return (
    <section className="snap-screen snap-center">
      <p className="snap-kicker">Buildlings</p>
      <p className="snap-tag">Magnetic tiles</p>
      <input
        aria-label="First name"
        maxLength={16}
        value={name}
        placeholder="Your name"
        onChange={(event) => setName(event.target.value)}
      />
      <button className="snap-primary snap-wide" onClick={finish}>
        Start
      </button>
    </section>
  );
}

function Home() {
  const name = useSnap((s) => s.name);
  const go = useSnap((s) => s.go);
  const startFree = useSnap((s) => s.startFree);
  const startPuzzle = useSnap((s) => s.startPuzzle);
  const completed = useSnap((s) => s.completed);
  const tier = useSnap((s) => s.tier);
  const sound = useSnap((s) => s.sound);
  const setSound = useSnap((s) => s.setSound);
  const mascot = useSnap((s) => s.mascot);
  const next = PUZZLES.find(
    (puzzle) =>
      !completed.includes(puzzle.id) &&
      puzzle.id <= puzzleCap(tier) &&
      (puzzle.id === 1 || completed.includes(puzzle.id - 1)),
  );
  return (
    <section className="snap-screen snap-home">
      <header className="snap-top">
        <div>
          <p className="snap-kicker">Buildlings</p>
          <p className="snap-tag">Magnetic tiles</p>
          <h1>{name ? `Hi, ${name}` : "Hi, builder"}</h1>
        </div>
        <MascotFace id={mascot} />
        <button className="snap-icon" aria-label={sound ? "Turn sound off" : "Turn sound on"} onClick={() => setSound(!sound)}>
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      <button className="snap-hero" onClick={() => (next ? startPuzzle(next.id) : go("puzzles"))}>
        <span className="snap-stack" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>
          <strong>{next ? next.name : "All built"}</strong>
          <em>{next ? `${next.pieces.length} tiles · ${guideLabel(next.id)}` : "100 puzzles finished"}</em>
        </span>
        <span className="snap-hero-go">{next ? "Play" : "See"}</span>
      </button>
      <TrailPreview />
      <div className="snap-grid">
        <button className="snap-choice" data-tone="coral" onClick={startFree}>
          <span className="snap-choice-icon">
            <Hammer />
          </span>
          <strong>Free Build</strong>
          <em>Make your own</em>
        </button>
        <button className="snap-choice" data-tone="sky" onClick={() => go("puzzles")}>
          <span className="snap-choice-icon">
            <Puzzle />
          </span>
          <strong>Puzzles</strong>
          <em>Copy a build</em>
        </button>
        <button className="snap-choice" data-tone="gold" onClick={() => go("badges")}>
          <span className="snap-choice-icon">
            <Award />
          </span>
          <strong>Badges</strong>
          <em>Animals you earn</em>
        </button>
        <button className="snap-choice" data-tone="mint" onClick={() => go("account")}>
          <span className="snap-choice-icon">
            <UserRound />
          </span>
          <strong>Account</strong>
          <em>Name and plans</em>
        </button>
      </div>
    </section>
  );
}

function Puzzles() {
  const go = useSnap((s) => s.go);
  const startPuzzle = useSnap((s) => s.startPuzzle);
  const completed = useSnap((s) => s.completed);
  const tier = useSnap((s) => s.tier);
  const notice = useSnap((s) => s.notice);
  return (
    <section className="snap-screen">
      <header className="snap-top">
        <button className="snap-icon" aria-label="Back" onClick={() => go("home")}>
          <ArrowLeft />
        </button>
        <div>
          <h1>Puzzles</h1>
          <p>{completed.length} finished</p>
        </div>
      </header>
      {notice ? <p className="snap-note">{notice}</p> : null}
      <div className="snap-puzzle-grid">
        {PUZZLES.map((puzzle) => {
          const done = completed.includes(puzzle.id);
          const tierLocked = !TEST_UNLOCK && puzzle.id > puzzleCap(tier);
          const sequenceLocked = !TEST_UNLOCK && puzzle.id > 1 && !completed.includes(puzzle.id - 1) && !completed.includes(puzzle.id);
          const locked = tierLocked || sequenceLocked;
          const nextOpen = !done && !locked && (puzzle.id === 1 || completed.includes(puzzle.id - 1));
          return (
            <button
              key={puzzle.id}
              className={done ? "snap-puzzle is-done" : nextOpen ? "snap-puzzle is-next" : locked ? "snap-puzzle is-locked" : "snap-puzzle"}
              onClick={() => startPuzzle(puzzle.id)}
            >
              <span className="snap-puzzle-id">{locked ? <Lock /> : puzzle.id}</span>
              <strong>{puzzle.name}</strong>
              <span>
                {puzzle.pieces.length} tiles · {guideLabel(puzzle.id)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function DeleteBubble() {
  const selected = useSnap((s) => s.selected);
  const removeSelected = useSnap((s) => s.removeSelected);
  const [pos, setPos] = useState({ x: 0, y: 0, on: false });
  useEffect(() => subscribeDelete(setPos), []);
  if (selected == null || !pos.on) return null;
  return (
    <button
      type="button"
      className="snap-delete"
      aria-label="Delete tile"
      style={{ position: "fixed", left: pos.x, top: pos.y, transform: "translate(-20%, -120%)", zIndex: 30 }}
      onPointerDown={(event) => {
        event.stopPropagation();
        orbitLock.picked = true;
      }}
      onClick={(event) => {
        event.stopPropagation();
        deleteCue.shrink = performance.now();
        playTone("pop");
        window.setTimeout(() => {
          deleteCue.shrink = 0;
          removeSelected();
          setDeleteAnchor({ x: 0, y: 0, on: false });
        }, 170);
      }}
    >
      <Trash2 />
    </button>
  );
}

function BuildChrome({ mode }: { mode: "free" | "play" }) {
  const [yaw, setYaw] = useState(0.75);
  const [pitch, setPitch] = useState(0.48);
  const [picture, setPicture] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalZoom, setGoalZoom] = useState(1);
  const [goalYaw, setGoalYaw] = useState(0.75);
  const [goalPitch, setGoalPitch] = useState(0.48);
  const [mounted, setMounted] = useState(false);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number; active: boolean } | null>(null);
  const goalDrag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const goalPointers = useRef(new Map<number, { x: number; y: number }>());
  const goalPinch = useRef<{ distance: number; zoom: number } | null>(null);
  const go = useSnap((s) => s.go);
  const placed = useSnap((s) => s.placed);
  const puzzleId = useSnap((s) => s.puzzleId);
  const tier = useSnap((s) => s.tier);
  const notice = useSnap((s) => s.notice);
  const trayShape = useSnap((s) => s.trayShape);
  const trayColor = useSnap((s) => s.trayColor);
  const trayCutout = useSnap((s) => s.trayCutout);
  const trayFacing = useSnap((s) => s.trayFacing);
  const setTray = useSnap((s) => s.setTray);
  const undoLast = useSnap((s) => s.undoLast);
  const finishFree = useSnap((s) => s.finishFree);
  const showLock = useSnap((s) => s.showLock);
  const bump = useSnap((s) => s.bump);
  const puzzle = PUZZLES.find((p) => p.id === puzzleId);
  const full = mode === "free" && placed.length >= pieceLimit(tier);
  const win = useSnap((s) => s.win);
  const live = win && ((mode === "free" && win.kind === "free") || (mode === "play" && win.kind === "puzzle")) ? win : null;
  const finale = useFinale(live);
  const quiet = picture || full || Boolean(live);
  const zone = live?.puzzleId ? zoneFor(live.puzzleId) : null;
  useEffect(() => setMounted(true), []);

  return (
    <section className={live ? `snap-play is-win${finale.show.hudOut ? " is-hud-out" : ""}${finale.show.stage ? " is-stage" : ""}` : "snap-play"}>
      <DeleteBubble />
      {live && finale.show.stage ? (
        <div className="finale-back is-on">
          {zone ? <img src={zone.src} alt="" /> : <div className="finale-free-back" />}
          <div className="finale-vignette" />
        </div>
      ) : null}
      <header className="snap-top snap-float">
        <button className="snap-icon" aria-label="Back" onClick={() => go(mode === "free" ? "home" : "puzzles")}>
          <ArrowLeft />
        </button>
        <div>
          <h1>{mode === "free" ? "Free Build" : puzzle?.name}</h1>
          <p>
            {mode === "play" && puzzle
              ? `${placed.length}/${puzzle.pieces.length} · ${guideLabel(puzzle.id)}`
              : `${placed.length}/${pieceLimitLabel(tier)} tiles`}
          </p>
        </div>
        <div className="snap-tools">
          <button
            className={picture ? "snap-icon is-on" : "snap-icon"}
            aria-label={picture ? "Show empty spots" : "Hide empty spots"}
            aria-pressed={picture}
            onClick={() => setPicture((on) => !on)}
          >
            {picture ? <EyeOff /> : <Eye />}
          </button>
          <button className="snap-icon" aria-label="Turn the table" onClick={() => setYaw((value) => value + Math.PI / 4)}>
            <RotateCw />
          </button>
        </div>
      </header>
      <div className="snap-board">
      <div
        className="snap-stage"
        onPointerDown={(event) => {
          if (live) return;
          orbitLock.moved = false;
          orbitLock.picked = false;
          drag.current = { x: event.clientX, y: event.clientY, yaw, pitch, active: true };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start?.active) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (dx * dx + dy * dy > 64) orbitLock.moved = true;
          if (!orbitLock.moved) return;
          setYaw(start.yaw - dx * 0.01);
          setPitch(Math.min(1.15, Math.max(0.22, start.pitch + dy * 0.007)));
        }}
        onPointerUp={() => {
          const moved = orbitLock.moved;
          const picked = orbitLock.picked;
          if (drag.current) drag.current.active = false;
          if (!moved && !picked) useSnap.setState({ selected: null });
        }}
        onPointerCancel={() => {
          if (drag.current) drag.current.active = false;
        }}
      >
        {mode === "free" && !live ? <FreeCoach /> : null}
        {finale.show.castle ? <img className="finale-castle" src={`${import.meta.env.BASE_URL}map/landmark-castle.webp`} alt="" /> : null}
        {finale.show.stage ? <div className="finale-rays" /> : null}
        {mounted ? (
          <Suspense fallback={<p className="snap-note">Setting the table…</p>}>
            <TileCanvas yaw={yaw} pitch={pitch} quiet={quiet} />
          </Suspense>
        ) : null}
        {mode === "play" && puzzle && mounted && !picture && !goalOpen && !live ? (
          <button
            type="button"
            className="snap-goal"
            aria-label="Make the picture bigger"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              setGoalZoom(1);
              setGoalOpen(true);
            }}
          >
            <span>Copy this</span>
            <Suspense fallback={null}>
              <TileCanvas yaw={yaw} pitch={pitch} preview={puzzle.pieces} />
            </Suspense>
          </button>
        ) : null}
      </div>
      {goalOpen && puzzle && mounted ? (
        <div className="snap-goal-big" role="dialog" aria-label="Finished puzzle">
          <div
            className="snap-goal-view"
            onPointerDown={(event) => {
              goalPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
              event.currentTarget.setPointerCapture(event.pointerId);
              if (goalPointers.current.size === 2) {
                const [a, b] = [...goalPointers.current.values()];
                goalPinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: goalZoom };
                goalDrag.current = null;
              } else {
                goalDrag.current = { x: event.clientX, y: event.clientY, yaw: goalYaw, pitch: goalPitch };
              }
            }}
            onPointerMove={(event) => {
              if (!goalPointers.current.has(event.pointerId)) return;
              goalPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
              if (goalPointers.current.size >= 2 && goalPinch.current) {
                const [a, b] = [...goalPointers.current.values()];
                const distance = Math.hypot(a.x - b.x, a.y - b.y);
                const next = goalPinch.current.zoom * (distance / Math.max(1, goalPinch.current.distance));
                setGoalZoom(Math.min(3.2, Math.max(0.7, next)));
                return;
              }
              const start = goalDrag.current;
              if (!start) return;
              setGoalYaw(start.yaw - (event.clientX - start.x) * 0.01);
              setGoalPitch(Math.min(1.15, Math.max(0.22, start.pitch + (event.clientY - start.y) * 0.007)));
            }}
            onPointerUp={(event) => {
              goalPointers.current.delete(event.pointerId);
              if (goalPointers.current.size < 2) goalPinch.current = null;
              if (goalPointers.current.size === 0) goalDrag.current = null;
            }}
            onPointerCancel={(event) => {
              goalPointers.current.delete(event.pointerId);
              goalPinch.current = null;
              goalDrag.current = null;
            }}
          >
            <Suspense fallback={null}>
              <TileCanvas yaw={goalYaw} pitch={goalPitch} zoom={goalZoom} preview={puzzle.pieces} />
            </Suspense>
          </div>
          <button type="button" className="snap-goal-x" aria-label="Close the picture" onClick={() => setGoalOpen(false)}>
            ×
          </button>
          <div className="snap-goal-zoom">
            <button type="button" aria-label="Zoom in" onClick={() => setGoalZoom((value) => Math.min(3.2, value + 0.4))}>
              +
            </button>
            <button type="button" aria-label="Zoom out" onClick={() => setGoalZoom((value) => Math.max(0.7, value - 0.4))}>
              −
            </button>
          </div>
        </div>
      ) : null}
      <div className="snap-side">
      {notice ? <p className="snap-note">{notice}</p> : null}
      {mode === "play" && puzzle ? (
        <PuzzleTray puzzlePieces={puzzle.pieces} />
      ) : (
        <div className={bump ? "snap-tray is-wobble" : "snap-tray"} key={bump}>
          <div className="snap-kinds">
            {(
              [
                ["flat", "square", "none", "Floor"],
                ["wall", "square", "none", "Wall"],
                ["wall", "square", "window", "Window"],
                ["wall", "square", "door", "Door"],
                ["wall", "triangle", "none", "Triangle"],
                ["roof", "triangle", "none", "Roof"],
              ] as const
            ).map(([facing, shape, cutout, label]) => {
              const on = trayFacing === facing && trayShape === shape && trayCutout === cutout;
              const locked = pieceLocked(tier, cutout, trayColor);
              return (
                <button
                  key={label}
                  className={on ? "snap-chip is-on" : "snap-chip"}
                  aria-label={locked ? `${label} locked` : label}
                  onClick={() => {
                    if (pieceLocked(tier, cutout, trayColor)) {
                      showLock("pieces");
                      return;
                    }
                    setTray({ trayFacing: facing, trayShape: shape, trayCutout: cutout, trayRot: 0 });
                  }}
                >
                  <TileGlyph kind={cutout === "none" ? (facing === "flat" ? "flat" : facing === "roof" ? "roof" : shape === "triangle" ? "triangle" : "wall") : cutout} />
                  {pieceLocked(tier, cutout, "coral") ? <Lock /> : null}
                  <span className="snap-chip-label">{label}</span>
                </button>
              );
            })}
          </div>
          <div className="snap-colors">
            {TILE_COLORS.map((color) => {
              const locked = pieceLocked(tier, "none", color.id);
              return (
                <button
                  key={color.id}
                  aria-label={locked ? `${color.label} locked` : color.label}
                  className={trayColor === color.id ? "snap-swatch is-on" : locked ? "snap-swatch is-locked" : "snap-swatch"}
                  data-color={color.id}
                  onClick={() => {
                    if (locked) {
                      showLock("pieces");
                      return;
                    }
                    setTray({ trayColor: color.id });
                  }}
                >
                  {locked ? <Lock /> : null}
                  {locked ? <span className="snap-lock-word">Locked</span> : null}
                </button>
              );
            })}
          </div>
          {full || picture ? (
            <p>
              {full ? "Every tile is used." : "Empty spots are hidden."}
            </p>
          ) : null}
          <div className="snap-row">
            <button className="snap-icon" aria-label="Undo last tile" disabled={placed.length === 0} onClick={undoLast}>
              <Undo2 />
            </button>
            <button className="snap-done" aria-label="Finished" onClick={finishFree}>
              <Star />
              Finished
            </button>
          </div>
        </div>
      )}
      </div>
      </div>
      {live ? <FinaleOverlay win={live} show={finale.show} onSkip={finale.skip} /> : null}
    </section>
  );
}

function PuzzleTray({ puzzlePieces }: { puzzlePieces: Piece[] }) {
  const placed = useSnap((s) => s.placed);
  const held = useSnap((s) => s.held);
  const setHeld = useSnap((s) => s.setHeld);
  const undoLast = useSnap((s) => s.undoLast);
  const useHint = useSnap((s) => s.useHint);
  const picks = useMemo(() => {
    const order: Piece[] = [];
    for (const piece of puzzlePieces) {
      if (!order.some((have) => kindKey(have) === kindKey(piece))) order.push(piece);
    }
    return order.map((piece) => {
      const key = kindKey(piece);
      const need = puzzlePieces.filter((item) => kindKey(item) === key).length;
      const have = placed.filter((item) => kindKey(item) === key).length;
      return { piece, key, left: need - have };
    });
  }, [puzzlePieces, placed]);
  return (
    <div className="snap-tray">
      <div className="snap-picks">
        {picks.map(({ piece, key, left }) => (
          <button
            key={key}
            className={held && kindKey(held) === key ? "snap-pick is-on" : "snap-pick"}
            disabled={left <= 0}
            aria-label={`${piece.color} ${piece.shape}${piece.cutout === "none" ? "" : ` ${piece.cutout}`}, ${left} left`}
            onClick={() => setHeld({ shape: piece.shape, color: piece.color, cutout: piece.cutout })}
          >
            <span
              className={piece.shape === "triangle" ? "snap-mini is-tri" : piece.shape === "wheel" ? "snap-mini is-wheel" : piece.shape === "right" ? "snap-mini is-right" : "snap-mini"}
              style={
                piece.shape === "triangle"
                  ? { borderBottomColor: TILE_HEX[piece.color] }
                  : { background: TILE_HEX[piece.color] }
              }
            />
            <span>{left}</span>
            {piece.shape === "wheel" ? <TileGlyph kind="wheel" size={22} /> : piece.cutout === "window" || piece.cutout === "door" || piece.cutout === "arch" ? <TileGlyph kind={piece.cutout} size={22} /> : null}
          </button>
        ))}
      </div>
      <div className="snap-row">
        <button className="snap-secondary" aria-label="Undo" onClick={undoLast} disabled={placed.length === 0}>
          <Undo2 />
        </button>
        <button className="snap-secondary" aria-label="Extra help" onClick={useHint}>
          <Lightbulb />
        </button>
      </div>
    </div>
  );
}

function BadgePop({ badgeId, name, animal, onDone }: { badgeId: string; name: string; animal: string; onDone: () => void }) {
  const buddyFrom = useSnap((s) => s.buddyFrom);
  return (
    <div className="snap-pop" role="dialog" aria-label={`New buddy, ${animal}`}>
      {Array.from({ length: 8 }, (_, i) => (
        <img key={i} className="snap-pop-spark" src={`${import.meta.env.BASE_URL}celebrate/sparkle.webp`} alt="" style={{ left: `${8 + ((i * 12) % 80)}%`, animationDelay: `${i * 0.06}s` }} />
      ))}
      <p className="snap-kicker">New buddy!</p>
      <div className="snap-buddy-swap">
        <MascotFace id={buddyFrom} className="is-wave" />
        <MascotFace id={badgeId} className="is-hop" />
      </div>
      <h1>{animal}</h1>
      <p>{name}</p>
      <button className="snap-primary" onClick={onDone}>
        Hi!
      </button>
    </div>
  );
}

function BadgesScreen() {
  const go = useSnap((s) => s.go);
  const badges = useSnap((s) => s.badges);
  const tier = useSnap((s) => s.tier);
  const mascot = useSnap((s) => s.mascot);
  const chooseMascot = useSnap((s) => s.chooseMascot);
  const walking = BADGES.find((badge) => badge.id === mascot);
  return (
    <section className="snap-screen">
      <header className="snap-top">
        <button className="snap-icon" aria-label="Back" onClick={() => go("home")}>
          <ArrowLeft />
        </button>
        <div>
          <h1>Badges</h1>
          <p>{badges.length} earned</p>
        </div>
      </header>
      <div className="snap-mascot-pick">
        <MascotFace id={mascot} />
        <p>
          {walking ? walking.animal : "Cub"} is walking the trail
          <span>Tap an unlocked badge to choose your mascot.</span>
        </p>
      </div>
      <div className="snap-badge-grid">
        {BADGES.filter((badge) => badgeVisible(badge, tier)).map((badge) => {
          const on = badges.includes(badge.id);
          const picked = on && mascot === badge.id;
          if (!on) {
            return (
              <article key={badge.id} className="snap-badge" aria-disabled="true">
                <BadgeArt id={badge.id} earned={false} />
                <strong>{badge.name}</strong>
                <span>Not yet</span>
              </article>
            );
          }
          return (
            <button
              key={badge.id}
              type="button"
              className={picked ? "snap-badge is-on is-picked" : "snap-badge is-on"}
              aria-pressed={picked}
              aria-label={picked ? `${badge.animal}, walking the trail` : `Choose ${badge.animal} as mascot`}
              onClick={() => chooseMascot(badge.id)}
            >
              <BadgeArt id={badge.id} earned />
              <strong>{badge.name}</strong>
              <span>{badge.detail}</span>
              <em className="snap-badge-role">{picked ? "Walking the trail" : "Tap to choose"}</em>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const PLANS: { id: Tier; title: string; price: string; detail: string }[] = [
  { id: "free", title: "Free", price: "$0", detail: "30 tiles and the first 10 puzzles." },
  { id: "builder", title: "Builder", price: "$7.99/month", detail: "50 tiles and 50 puzzles." },
  { id: "master", title: "Master Builder", price: "$10.99/month", detail: "150 tiles and all 100 puzzles." },
  { id: "yearly", title: "Unlimited Yearly", price: "$49.99/year", detail: "150 tiles and all 100 puzzles for a year." },
  { id: "lifetime", title: "Unlock All", price: "$59.99", detail: "150 tiles and all 100 puzzles. Pay once." },
];

function priceSuffix(id: Tier): string {
  if (id === "yearly") return "/year";
  if (id === "builder" || id === "master") return "/month";
  return "";
}

function shownPrice(id: Tier, fallback: string, live: string | undefined, native: boolean, loaded: boolean): string {
  if (id === "free") return fallback;
  if (live) return `${live}${priceSuffix(id)}`;
  if (native) return loaded ? "App Store price" : "Loading App Store price";
  return fallback;
}

function Paywall() {
  const go = useSnap((s) => s.go);
  const choosePlan = useSnap((s) => s.choosePlan);
  const restorePlan = useSnap((s) => s.restorePlan);
  const tier = useSnap((s) => s.tier);
  const [prices, setPrices] = useState<Partial<Record<Tier, string>> | null>(null);
  useEffect(() => {
    if (!isNativeApp()) return;
    void storePrices().then(setPrices);
  }, []);
  const openDoc = (doc: "privacy" | "terms") => {
    useSnap.setState({ docBack: "paywall", view: doc });
  };
  return (
    <section className="snap-screen">
      <header className="snap-top">
        <button className="snap-icon" aria-label="Back" onClick={() => go("account")}>
          <ArrowLeft />
        </button>
        <div>
          <h1>Plans</h1>
          <p>{isNativeApp() ? "Apple handles the payment." : "This device only. Not a real charge."}</p>
        </div>
      </header>
      {PLANS.map((plan) => {
        const price = shownPrice(plan.id, plan.price, prices?.[plan.id], isNativeApp(), prices !== null);
        const current = tier === plan.id;
        const body = (
          <>
            <strong className="snap-dynamic">
              {plan.title} · {price}
            </strong>
            <span>{plan.detail}</span>
            {current ? <span className="snap-plan-status">On this device</span> : null}
          </>
        );
        if (isNativeApp() && plan.id === "free") {
          return (
            <div key={plan.id} className="snap-plan" aria-current={current ? "true" : undefined}>
              {body}
            </div>
          );
        }
        return (
          <button key={plan.id} className="snap-plan" aria-current={current ? "true" : undefined} onClick={() => choosePlan(plan.id)}>
            {body}
          </button>
        );
      })}
      <div className="snap-legal-note">
        <p>Builder and Master Builder renew every month. Unlimited Yearly renews every year. Unlock All is a single payment and does not renew. Family Sharing can include these plans. You get the tiles and puzzles named on the plan you have.</p>
        <p>Payment is charged to your Apple ID when you confirm. A subscription renews for the same price and length unless you cancel at least 24 hours before the period ends. Apple charges the renewal within 24 hours before the period ends. You can manage or cancel in your Apple ID subscriptions. Deleting the app does not cancel a subscription.</p>
      </div>
      <button className="snap-text" onClick={restorePlan}>
        Restore plan
      </button>
      <button className="snap-text" onClick={() => void manageSubscription()}>
        Manage or cancel
      </button>
      <div className="snap-row">
        <button className="snap-text" onClick={() => openDoc("privacy")}>
          Privacy Policy
        </button>
        <button className="snap-text" onClick={() => openDoc("terms")}>
          Terms of Use
        </button>
      </div>
    </section>
  );
}

function PrivacyPolicy() {
  const go = useSnap((s) => s.go);
  const back = useSnap((s) => s.docBack);
  return (
    <section className="snap-screen snap-doc">
      <header className="snap-top">
        <button className="snap-icon" aria-label="Back" onClick={() => go(back)}>
          <ArrowLeft />
        </button>
        <div>
          <h1>Privacy Policy</h1>
          <p>Effective {LEGAL_UPDATED}</p>
        </div>
      </header>
      <div className="snap-doc-body">
        <p>Buildlings is a puzzle and building game from Buildlings, Henderson, Nevada, United States. This policy explains what happens to information when you use the iPhone app.</p>
        <h2>What stays on your device</h2>
        <p>The app can store a first name, puzzle progress, badges, the sound setting, and saved builds. You do not have to enter a name. This information stays on the device. On iPhone it can also sync through your own iCloud account so a new phone can restore it. Buildlings does not receive it, does not sell it, and does not use it for advertising.</p>
        <h2>What we do not collect</h2>
        <p>Buildlings does not collect location, contacts, photos, or advertising identifiers. There is no account and there are no ads. The name, puzzles, and saved builds stay on this device.</p>
        <h2>If the game fails</h2>
        <p>
          When the game hits an error, or a purchase does not finish, it sends the app version, the screen you were on, and a short error text to Buildlings so the problem can be fixed. It does not send your name, your builds, or an identifier for this device. The same error is sent at most once a day from this device. It is not used for advertising. Questions: {SUPPORT_EMAIL}.
        </p>
        <h2>Payments</h2>
        <p>Subscriptions are processed by Apple. Apple receives the payment details. Buildlings does not receive your card number or your Apple ID password.</p>
        <h2>Children</h2>
        <p>The game can be played by children with a parent. A name, if one is typed in, never leaves the device. An error report does not include that name.</p>
        <h2>How to delete it</h2>
        <p>Uninstalling the app removes the name, progress, and saved builds from that device. An error report does not include the name or the builds. To ask about a report, email {SUPPORT_EMAIL}.</p>
        <h2>Your rights</h2>
        <p>If you are in the European Economic Area or the United Kingdom, you can ask for access, correction, or deletion of personal data a company holds about you. Buildlings does not hold a copy. Uninstalling the app removes what is on the device. Questions: {SUPPORT_EMAIL}.</p>
        {isNativeApp() ? null : (
          <p>
            <a href={PRIVACY_URL} target="_blank" rel="noreferrer">
              Open this policy on the web
            </a>
          </p>
        )}
      </div>
    </section>
  );
}

function TermsOfUse() {
  const go = useSnap((s) => s.go);
  const back = useSnap((s) => s.docBack);
  return (
    <section className="snap-screen snap-doc">
      <header className="snap-top">
        <button className="snap-icon" aria-label="Back" onClick={() => go(back)}>
          <ArrowLeft />
        </button>
        <div>
          <h1>Terms of Use</h1>
          <p>Effective {LEGAL_UPDATED}</p>
        </div>
      </header>
      <div className="snap-doc-body">
        <p>These terms are an agreement between you and Buildlings, Henderson, Nevada, United States, not with Apple. Apple is not responsible for the app or its content.</p>
        <h2>The license</h2>
        <p>You receive a personal, non-transferable license to use Buildlings on Apple devices you own or control. You may not copy, sell, or reverse engineer the app except where the law allows it.</p>
        <h2>Plans</h2>
        <p>Free includes 30 tiles and puzzles 1 through 10. Builder renews every month and includes 50 tiles and puzzles 1 through 50. Master Builder renews every month and includes 150 tiles and all 100 puzzles. Unlimited Yearly renews every year and includes 150 tiles and all 100 puzzles. Unlock All is a one-time purchase with 150 tiles and all 100 puzzles, and it does not renew. The price on the Plans screen is the price Apple charges in your currency.</p>
        <p>Payment is charged to your Apple ID when you confirm. A subscription renews for the same length and price unless you cancel at least 24 hours before the period ends. Apple charges the renewal within 24 hours before the period ends. Manage or cancel in your Apple ID subscriptions. Deleting the app does not cancel a subscription. Unlock All does not renew. The subscriptions are one group, so only one subscription can be active. Unlock All stays on if you also have a subscription. When a subscription ends and Unlock All is not owned, the app returns to Free. Refunds are handled by Apple. Family Sharing can include these plans.</p>
        <h2>Support</h2>
        <p>Buildlings, not Apple, is responsible for the app, for support, and for product claims. The app is provided as is. If it fails an applicable warranty, you may ask Apple for a refund of the app price. Apple has no other warranty duty for the app.</p>
        <h2>Apple</h2>
        <p>Apple and Apple's subsidiaries are third-party beneficiaries of these terms and may enforce them. Questions: {SUPPORT_EMAIL}. These terms follow the laws of the State of Nevada, except where the law where you live says otherwise.</p>
        {isNativeApp() ? null : (
          <p>
            <a href={TERMS_URL} target="_blank" rel="noreferrer">
              Open these terms on the web
            </a>
          </p>
        )}
      </div>
    </section>
  );
}

function UpgradeOffer() {
  const offer = useSnap((s) => s.offer);
  const dismissOffer = useSnap((s) => s.dismissOffer);
  const go = useSnap((s) => s.go);
  const [prices, setPrices] = useState<Partial<Record<Tier, string>> | null>(null);
  useEffect(() => {
    if (!offer || !isNativeApp()) return;
    void storePrices().then(setPrices);
  }, [offer]);
  if (!offer) return null;
  return (
    <div className="snap-pop" role="dialog" aria-label="Paid plans">
      <p className="snap-kicker">For a parent</p>
      <h1>The rest of the puzzles are on a paid plan.</h1>
      <div className="snap-offer-plans">
        {PLANS.filter((plan) => plan.id !== "free").map((plan) => {
          const live = prices?.[plan.id];
          const price = shownPrice(plan.id, plan.price, live, isNativeApp(), prices !== null);
          return (
            <p key={plan.id}>
              <strong>
                {plan.title} · {price}
              </strong>
              <span>{plan.detail}</span>
            </p>
          );
        })}
      </div>
      <button
        className="snap-primary"
        onClick={() => {
          dismissOffer();
          go("paywall");
        }}
      >
        Plans
      </button>
      <button className="snap-text" onClick={dismissOffer}>
        Close
      </button>
    </div>
  );
}

function PadlockCard() {
  const lock = useSnap((s) => s.lock);
  const hideLock = useSnap((s) => s.hideLock);
  const go = useSnap((s) => s.go);
  const [prices, setPrices] = useState<Partial<Record<Tier, string>> | null>(null);
  useEffect(() => {
    if (!lock || !isNativeApp()) return;
    void storePrices().then(setPrices);
  }, [lock]);
  if (!lock) return null;
  const priceOf = (id: Tier, fallback: string) => shownPrice(id, fallback, prices?.[id], isNativeApp(), prices !== null);
  return (
    <div className="snap-pop snap-lock" role="dialog" aria-label="Locked">
      <div className="snap-lock-card">
        <button className="snap-lock-x" aria-label="Close" onClick={hideLock}>
          <X />
        </button>
        <div className="snap-lock-art" aria-hidden="true">
          <TileGlyph kind="window" />
          <TileGlyph kind="door" />
          <i data-color="lilac" />
          <i data-color="blush" />
        </div>
        <p>Unlock 150 tiles, windows, doors and every color.</p>
        <div className="snap-lock-prices">
          {PLANS.filter((plan) => plan.id !== "free").map((plan) => (
            <p key={plan.id}>
              <strong>{plan.title}</strong>
              <span>{priceOf(plan.id, plan.price)}</span>
            </p>
          ))}
        </div>
        <button
          className="snap-secondary"
          onClick={() => {
            hideLock();
            go("paywall");
          }}
        >
          More tiles
        </button>
      </div>
    </div>
  );
}

function Account() {
  const go = useSnap((s) => s.go);
  const name = useSnap((s) => s.name);
  const setName = useSnap((s) => s.setName);
  const tier = useSnap((s) => s.tier);
  const sound = useSnap((s) => s.sound);
  const setSound = useSnap((s) => s.setSound);
  const saved = useSnap((s) => s.saved);
  const loadBuild = useSnap((s) => s.loadBuild);
  const deleteBuild = useSnap((s) => s.deleteBuild);
  const signOut = useSnap((s) => s.signOut);
  const notice = useSnap((s) => s.notice);
  return (
    <section className="snap-screen">
      <header className="snap-top">
        <button className="snap-icon" aria-label="Back" onClick={() => go("home")}>
          <ArrowLeft />
        </button>
        <div>
          <h1>Account</h1>
          <p>{tierName(tier)}</p>
        </div>
        <button className="snap-icon" aria-label={sound ? "Turn sound off" : "Turn sound on"} onClick={() => setSound(!sound)}>
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {notice ? <p className="snap-note">{notice}</p> : null}
      <label className="snap-field">
        Name
        <input aria-label="First name" maxLength={16} value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button className="snap-plan" onClick={() => go("paywall")}>
        <strong>Plans</strong>
        <span>
          {tierName(tier)} · {pieceLimitLabel(tier)} tiles
        </span>
      </button>
      <div className="snap-row">
        <button className="snap-text" onClick={() => useSnap.setState({ docBack: "account", view: "privacy" })}>
          Privacy Policy
        </button>
        <button className="snap-text" onClick={() => useSnap.setState({ docBack: "account", view: "terms" })}>
          Terms of Use
        </button>
      </div>
      {saved.length > 0 ? (
        <div className="snap-saved">
          {saved.map((build) => (
            <div key={build.id} className="snap-saved-row">
              <button onClick={() => loadBuild(build.id)}>
                {build.name} · {build.pieces.length} tiles
              </button>
              <button className="snap-icon" aria-label={`Delete ${build.name}`} onClick={() => deleteBuild(build.id)}>
                <Trash2 />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p>Saved builds show up here.</p>
      )}
      <div className="snap-legal-note">
        <p>If the game hits an error, Buildlings receives the version, the screen, and the error text. Your name is not included.</p>
      </div>
      <button className="snap-text" onClick={signOut}>
        Sign out
      </button>
    </section>
  );
}

export function SnapApp() {
  const hydrate = useSnap((s) => s.hydrate);
  const applyNativeTier = useSnap((s) => s.applyNativeTier);
  const applyCloud = useSnap((s) => s.applyCloud);
  const ready = useSnap((s) => s.ready);
  const view = useSnap((s) => s.view);
  const offer = useSnap((s) => s.offer);
  const fresh = useSnap((s) => s.fresh);
  const win = useSnap((s) => s.win);
  const dismissFresh = useSnap((s) => s.dismissFresh);
  const popped = fresh[0] && !win ? BADGES.find((badge) => badge.id === fresh[0]) : undefined;
  useEffect(() => {
    hydrate();
    watchDiagnostics({
      screen: () => useSnap.getState().view,
      name: () => useSnap.getState().name,
    });
    void (async () => {
      const json = await loadCloud();
      if (json) applyCloud(json);
      const tier = await currentNative();
      if (tier) applyNativeTier(tier);
    })();
    watchNativeTier((tier) => applyNativeTier(tier));
    watchCloud((json) => applyCloud(json));
    void prepareStatusBar();
  }, [hydrate, applyNativeTier, applyCloud]);
  if (!ready) return <main className="snap-app" />;
  return (
    <main className="snap-app">
      {view === "onboarding" ? <Onboarding /> : null}
      {view === "home" ? <Home /> : null}
      {view === "trail" ? <TrailScreen /> : null}
      {view === "free" ? <BuildChrome mode="free" /> : null}
      {view === "puzzles" ? <Puzzles /> : null}
      {view === "play" ? <BuildChrome mode="play" /> : null}
      {view === "badges" ? <BadgesScreen /> : null}
      {view === "account" ? <Account /> : null}
      {view === "paywall" ? <Paywall /> : null}
      {view === "privacy" ? <PrivacyPolicy /> : null}
      {view === "terms" ? <TermsOfUse /> : null}
      {offer && fresh.length === 0 ? <UpgradeOffer /> : null}
      {popped ? <BadgePop badgeId={popped.id} name={popped.name} animal={popped.animal} onDone={dismissFresh} /> : null}
      <PadlockCard />
    </main>
  );
}
