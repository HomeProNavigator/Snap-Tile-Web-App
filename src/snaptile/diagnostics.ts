/** Mark sent with an error report so a phone build can be told apart. Bump when shipping a fix. */
export const APP_VERSION = "2026.11.30";

const DEFAULT_URL = "https://snaptiletest.netlify.app/api/diagnostics";
const SEEN_KEY = "snaptile-diag";
const MESSAGE_MAX = 180;

export const SCREENS = [
  "onboarding",
  "home",
  "free",
  "puzzles",
  "play",
  "badges",
  "account",
  "paywall",
  "privacy",
  "terms",
  "trail",
] as const;

export type DiagnosticKind = "error" | "purchase";

export type DiagnosticReport = {
  v: string;
  kind: DiagnosticKind;
  screen: string;
  message: string;
};

let nameOf = () => "";
let screenOf = () => "other";
let watching = false;

function configuredUrl(): string {
  const fromEnv = import.meta.env?.VITE_DIAGNOSTICS_URL;
  if (typeof fromEnv === "string") return fromEnv.trim();
  return DEFAULT_URL;
}

export function cleanMessage(message: unknown, name: string): string {
  let text = "";
  if (typeof message === "string") text = message;
  else if (message instanceof Error) text = message.message;
  text = text.replace(/\s+/g, " ").trim();
  const who = name.trim();
  if (who.length >= 2) {
    text = text.split(who).join(" ");
    text = text.replace(/\s+/g, " ").trim();
  }
  text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "").replace(/\s+/g, " ").trim();
  if (text.length > MESSAGE_MAX) text = text.slice(0, MESSAGE_MAX).trim();
  return text;
}

export function buildReport(input: {
  kind: string;
  message: unknown;
  screen?: string;
  name?: string;
  version?: string;
}): DiagnosticReport | null {
  if (input.kind !== "error" && input.kind !== "purchase") return null;
  const message = cleanMessage(input.message, input.name ?? "");
  if (!message) return null;
  const screen = (SCREENS as readonly string[]).includes(input.screen ?? "") ? input.screen! : "other";
  const version = (input.version ?? APP_VERSION).replace(/[^\w.-]/g, "").slice(0, 32) || APP_VERSION;
  return { v: version, kind: input.kind, screen, message };
}

export function signatureOf(report: DiagnosticReport): string {
  return `${report.kind}|${report.screen}|${report.message}`;
}

export function rememberSend(
  seen: Record<string, string>,
  signature: string,
  day: string,
): { seen: Record<string, string>; fresh: boolean } {
  if (seen[signature] === day) return { seen, fresh: false };
  const next = { ...seen, [signature]: day };
  const keys = Object.keys(next);
  if (keys.length > 40) {
    for (const key of keys.slice(0, keys.length - 40)) delete next[key];
  }
  return { seen: next, fresh: true };
}

export function reportDiagnostic(input: { kind: DiagnosticKind; message: unknown; screen?: string }) {
  if (typeof window === "undefined") return;
  const report = buildReport({
    kind: input.kind,
    message: input.message,
    screen: input.screen ?? screenOf(),
    name: nameOf(),
  });
  if (!report) return;
  const day = new Date().toISOString().slice(0, 10);
  let seen: Record<string, string> = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(SEEN_KEY) || "{}") as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) seen = parsed as Record<string, string>;
  } catch {
    seen = {};
  }
  const decision = rememberSend(seen, signatureOf(report), day);
  if (!decision.fresh) return;
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(decision.seen));
  } catch {
    /* storage full: still send this once */
  }
  const url = configuredUrl();
  if (!url || url === "off") return;
  void fetch(url, {
    method: "POST",
    mode: "cors",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(report),
    keepalive: true,
  }).catch(() => undefined);
}

export function watchDiagnostics(read: { screen: () => string; name: () => string }) {
  screenOf = read.screen;
  nameOf = read.name;
  if (watching || typeof window === "undefined") return;
  watching = true;
  window.addEventListener("error", (event) => {
    reportDiagnostic({ kind: "error", message: event.error ?? event.message });
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    const message = reason instanceof Error ? reason.message : typeof reason === "string" ? reason : "Unhandled rejection";
    reportDiagnostic({ kind: "error", message });
  });
}
