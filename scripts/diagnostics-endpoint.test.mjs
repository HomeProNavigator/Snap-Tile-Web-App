import assert from "node:assert/strict";
import test from "node:test";
import { sanitize } from "../netlify/functions/diagnostics.mjs";

test("the endpoint keeps only the four report fields", () => {
  const report = sanitize({
    v: "2026.11.30",
    kind: "error",
    screen: "play",
    message: "Board failed",
    name: "Carson",
    id: "device-1",
  });
  assert.deepEqual(report, {
    v: "2026.11.30",
    kind: "error",
    screen: "play",
    message: "Board failed",
  });
});

test("a tap log and a blank message are refused", () => {
  assert.equal(sanitize({ v: "1", kind: "tap", screen: "paywall", message: "opened" }), null);
  assert.equal(sanitize({ v: "1", kind: "error", screen: "play", message: "   " }), null);
  assert.equal(sanitize({ v: "", kind: "error", screen: "play", message: "Boom" }), null);
});
