import assert from "node:assert/strict";
import test from "node:test";
import { buildReport, cleanMessage, rememberSend, signatureOf } from "./diagnostics.ts";

test("an error report is only version, screen, and text", () => {
  const report = buildReport({
    kind: "error",
    screen: "play",
    message: "Cannot read tiles",
    name: "Carson",
  });
  assert.deepEqual(Object.keys(report ?? {}).sort(), ["kind", "message", "screen", "v"]);
  assert.equal(report?.screen, "play");
  assert.equal(report?.kind, "error");
  assert.equal(JSON.stringify(report).includes("Carson"), false);
});

test("the saved name is stripped from the error text", () => {
  const report = buildReport({
    kind: "purchase",
    screen: "paywall",
    name: "Carson",
    message: "Purchase failed for Carson",
  });
  assert.equal(report?.message, "Purchase failed for");
  assert.equal(report?.kind, "purchase");
});

test("email addresses are not sent", () => {
  assert.equal(cleanMessage("mail parent@example.com now", ""), "mail now");
});

test("unknown screens collapse, and empty text is dropped", () => {
  assert.equal(buildReport({ kind: "error", screen: "secret-id", message: "Boom" })?.screen, "other");
  assert.equal(buildReport({ kind: "error", message: "   " }), null);
  assert.equal(buildReport({ kind: "tap", message: "clicked plans" }), null);
});

test("the same error is sent once per day", () => {
  const report = buildReport({ kind: "error", screen: "play", message: "Boom" });
  assert.ok(report);
  const signature = signatureOf(report);
  const first = rememberSend({}, signature, "2026-11-30");
  assert.equal(first.fresh, true);
  const second = rememberSend(first.seen, signature, "2026-11-30");
  assert.equal(second.fresh, false);
  const nextDay = rememberSend(second.seen, signature, "2026-12-01");
  assert.equal(nextDay.fresh, true);
});
