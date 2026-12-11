import { TEST_UNLOCK } from "./test-mode";

export type Shape = "square" | "triangle" | "right" | "wheel";
export type Cutout = "none" | "window" | "door" | "arch";
export type TileColor = "coral" | "gold" | "mint" | "sky" | "lilac" | "blush";
export type Tier = "free" | "builder" | "master" | "yearly" | "lifetime";
export type Difficulty = "easy" | "moderate" | "advanced" | "expert";
export type Plane = "floor" | "wallx" | "wallz" | "roofx" | "roofz";
export type Turn = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Piece = {
  shape: Shape;
  cutout: Cutout;
  rot: Turn;
  x: number;
  y: number;
  z: number;
  plane: Plane;
  lean: -1 | 1;
  color: TileColor;
};

export const TILE_COLORS: { id: TileColor; label: string; hex: string }[] = [
  { id: "coral", label: "Coral", hex: "#ff5c45" },
  { id: "gold", label: "Gold", hex: "#ffb20a" },
  { id: "mint", label: "Mint", hex: "#2fce78" },
  { id: "sky", label: "Sky", hex: "#3aa0ff" },
  { id: "lilac", label: "Lilac", hex: "#a86bff" },
  { id: "blush", label: "Blush", hex: "#ff62b3" },
];

export const TILE_HEX: Record<TileColor, string> = Object.fromEntries(
  TILE_COLORS.map((c) => [c.id, c.hex]),
) as Record<TileColor, string>;

export type TileKind = { shape: Shape; color: TileColor; cutout: Cutout };

export function sameKind(a: TileKind, b: TileKind): boolean {
  return a.shape === b.shape && a.color === b.color && a.cutout === b.cutout;
}

export function kindKey(kind: TileKind): string {
  return `${kind.shape}|${kind.cutout}|${kind.color}`;
}
export const PITCH = Math.PI / 3;

export function pieceLimit(tier: Tier): number {
  if (TEST_UNLOCK) return 150;
  if (tier === "free") return 30;
  if (tier === "builder") return 50;
  return 150;
}

export function pieceLimitLabel(tier: Tier): string {
  if (TEST_UNLOCK) return "150";
  if (tier === "free") return "30";
  if (tier === "builder") return "50";
  return "150";
}

export function pieceLocked(tier: Tier, cutout: Cutout, color: TileColor): boolean {
  if (TEST_UNLOCK || tier !== "free") return false;
  if (cutout === "window" || cutout === "door") return true;
  return color === "lilac" || color === "blush";
}

export function puzzleCap(tier: Tier): number {
  if (TEST_UNLOCK) return 100;
  if (tier === "free") return 10;
  if (tier === "builder") return 50;
  return 100;
}

export function tierName(tier: Tier): string {
  if (tier === "free") return "Free";
  if (tier === "builder") return "Builder";
  if (tier === "master") return "Master Builder";
  if (tier === "lifetime") return "Unlock All";
  return "Unlimited Yearly";
}

export function isTier(value: unknown): value is Tier {
  return value === "free" || value === "builder" || value === "master" || value === "yearly" || value === "lifetime";
}

export function normalizePiece(raw: Partial<Piece> & Pick<Piece, "shape" | "color" | "x" | "z">): Piece {
  return {
    shape: raw.shape,
    cutout: raw.cutout ?? "none",
    rot: raw.rot ?? 0,
    x: raw.x,
    y: raw.y ?? 0,
    z: raw.z,
    plane: raw.plane ?? "floor",
    lean: raw.lean ?? 1,
    color: raw.color,
  };
}

export function samePiece(a: Piece, b: Piece): boolean {
  return (
    a.shape === b.shape &&
    a.cutout === b.cutout &&
    a.rot === b.rot &&
    a.x === b.x &&
    a.y === b.y &&
    a.z === b.z &&
    a.plane === b.plane &&
    a.lean === b.lean &&
    a.color === b.color
  );
}

export function occupancyKey(p: Piece): string {
  const face = `${p.plane}|${p.x}|${p.y}|${p.z}|${p.lean}`;
  return p.shape === "wheel" ? `${face}|wheel` : face;
}

export function pieceKey(p: Piece): string {
  return `${p.shape}|${p.cutout}|${p.rot}|${occupancyKey(p)}|${p.color}`;
}

export function topY(p: Piece): number {
  if (p.plane === "floor") return p.y;
  if (p.plane === "wallx" || p.plane === "wallz") return p.y + 1;
  return p.y + 1 + Math.sin(PITCH);
}
