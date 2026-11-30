const SCREENS = new Set([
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
  "other",
]);

const MESSAGE_MAX = 180;

function cors(status, body) {
  return new Response(body ?? null, {
    status,
    headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, GET, OPTIONS",
      "access-control-allow-headers": "content-type, authorization",
      "cache-control": "no-store",
    },
  });
}

export function sanitize(body) {
  if (!body || typeof body !== "object") return null;
  if (body.kind !== "error" && body.kind !== "purchase") return null;
  if (typeof body.message !== "string") return null;
  const message = body.message.replace(/\s+/g, " ").trim().slice(0, MESSAGE_MAX);
  if (!message) return null;
  const screen = SCREENS.has(body.screen) ? body.screen : "other";
  const version = typeof body.v === "string" ? body.v.replace(/[^\w.-]/g, "").slice(0, 32) : "";
  if (!version) return null;
  return { v: version, kind: body.kind, screen, message };
}

function hash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

async function remember(report) {
  const { getStore } = await import("@netlify/blobs");
  const store = getStore("buildlings-diagnostics");
  const day = new Date().toISOString().slice(0, 10);
  const key = `${day}:${report.v}:${report.kind}:${report.screen}:${hash(report.message)}`;
  const prev = await store.get(key, { type: "json" });
  const count = (prev && typeof prev.count === "number" ? prev.count : 0) + 1;
  const row = { ...report, count, last: new Date().toISOString() };
  await store.setJSON(key, row);
  return row;
}

async function listReports() {
  const { getStore } = await import("@netlify/blobs");
  const store = getStore("buildlings-diagnostics");
  const listed = await store.list();
  const blobs = listed.blobs ?? [];
  const rows = [];
  for (const blob of blobs.slice(-100)) {
    const row = await store.get(blob.key, { type: "json" });
    if (row) rows.push(row);
  }
  rows.sort((a, b) => String(b.last).localeCompare(String(a.last)));
  return rows;
}

export default async function handle(request) {
  if (request.method === "OPTIONS") return cors(204);
  if (request.method === "GET") {
    const expected = process.env.DIAGNOSTICS_READ_KEY;
    const header = request.headers.get("authorization") ?? "";
    if (!expected || header !== `Bearer ${expected}`) return cors(404);
    try {
      const reports = await listReports();
      return cors(200, JSON.stringify({ reports }));
    } catch {
      return cors(503, JSON.stringify({ error: "The report store is not ready." }));
    }
  }
  if (request.method !== "POST") return cors(405);
  let body;
  try {
    body = await request.json();
  } catch {
    return cors(400);
  }
  const report = sanitize(body);
  if (!report) return cors(400);
  console.log(JSON.stringify({ diagnostics: report }));
  try {
    await remember(report);
  } catch {
    /* the log line above is the record if storage is not configured */
  }
  return cors(204);
}

export const handler = async (event) => {
  const body = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : event.body;
  const request = new Request(`https://reports.local${event.path || "/api/diagnostics"}`, {
    method: event.httpMethod,
    headers: event.headers,
    body: event.httpMethod === "GET" || event.httpMethod === "HEAD" ? undefined : body,
  });
  const response = await handle(request);
  const text = await response.text();
  return {
    statusCode: response.status,
    headers: Object.fromEntries(response.headers.entries()),
    body: text,
  };
};
