// Run with node --test scripts/test-seeder-dashboard.cjs. No browser dependencies.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const ctx = vm.createContext({
  document: { addEventListener() {} },
  extra: { names: { abc: "org/repo" } },
  esc: (s) => String(s).replaceAll("<", "&lt;"),
});
vm.runInContext(
  fs.readFileSync(
    path.join(__dirname, "../pkg/seeder/dashboard/insights.js"),
    "utf8",
  ),
  ctx,
);

test("direction and filters include simultaneous transfers", () => {
  const both = { up: 1, down: 2 };
  assert.equal(ctx.direction(both), "Both");
  for (const v of ["All", "Sending", "Receiving", "Both"])
    assert.ok(ctx.matchesFlow(both, v));
  assert.equal(ctx.direction({}), "Idle");
  assert.equal(ctx.direction({ up: 1 }), "Sending");
  assert.equal(ctx.direction({ down: 1 }), "Receiving");
});
test("group by torrent and relative path, deduplicate recipients, exclude download-only peers", () => {
  const row = {
    hash: "abc",
    path: "<file>",
    peer: "a",
    address: "home",
    sent: 10,
    received: 3,
    sessions: 1,
    last_sent: 10,
  };
  const groups = ctx.grouped([
    row,
    { ...row, up: 5 },
    { ...row, peer: "b", last_sent: 30 },
    { ...row, peer: "c", sent: 0, address: "other", sessions: 0 },
    { ...row, hash: "def" },
  ]);
  assert.equal(groups.size, 2);
  const x = groups.get(JSON.stringify(["abc", "<file>"]));
  assert.equal(x.sent, 30);
  assert.equal(x.received, 12);
  assert.equal(x.peers.size, 2);
  assert.equal(x.addresses.size, 1);
  assert.equal(x.sessions, 3);
  assert.equal(x.last_sent, 30);
  assert.equal(x.up, 5);
  assert.ok(!ctx.fileButton(x).includes("<file>"));
});
test("metric hints include a definition and an example", () => {
  for (const [name, pair] of Object.entries(vm.runInContext("help", ctx))) {
    assert.ok(pair[0] && pair[1], name);
    assert.ok(ctx.hint(name).includes("aria-label"), name);
  }
  assert.equal(ctx.hint("constructor"), "");
});

test("chart scales cover the peak with uniform intervals and a zero baseline", () => {
  for (const peak of [0, 0.003, 0.5, 7, 120, 15500, 3.14e12]) {
    const { max, ticks } = ctx.chartScale(peak);
    assert.ok(max >= peak && max > 0);
    assert.equal(ticks[0], max);
    assert.equal(ticks.at(-1), 0);
    assert.ok(ticks.length >= 2 && ticks.length <= 5);
    const step = max / (ticks.length - 1);
    for (let i = 1; i < ticks.length; i++)
      assert.ok(Math.abs(ticks[i - 1] - ticks[i] - step) < step * 1e-9);
  }
});
test("count charts never label fractional samples", () => {
  for (let peak = 0; peak <= 100; peak++) {
    const { ticks, max } = ctx.chartScale(peak, true);
    assert.ok(ticks.every(Number.isInteger));
    assert.ok(max >= peak && ticks.length <= 5);
  }
});
