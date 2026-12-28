import test from "node:test";
import assert from "node:assert/strict";
import { createWindowMessenger, WALLET_MESSAGE_NAMESPACE as namespace } from "../src/shared/window-messaging.js";

function setup(t) {
  const target = new EventTarget();
  globalThis.window = target;
  globalThis.location = new URL("https://wallet.test");
  const dispatch = (data, origin = location.origin) => {
    target.dispatchEvent(Object.assign(new Event("message"), { data, source: target, origin }));
  };
  target.postMessage = payload => {
    const data = structuredClone(payload);
    queueMicrotask(() => dispatch(data));
  };
  const client = createWindowMessenger({ namespace });
  const bridge = createWindowMessenger({ namespace });
  t.after(() => {
    client.removeAllListeners();
    bridge.removeAllListeners();
    delete globalThis.window;
    delete globalThis.location;
  });
  return { client, bridge, dispatch };
}

test("simultaneous wallet messages of the same type resolve to the correct callers", async t => {
  const { client, bridge } = setup(t);
  const gate = Promise.withResolvers();
  bridge.onMessage("read", async ({ data }) => {
    if (data === "first") await gate.promise;
    return data;
  });
  const first = client.sendMessage("read", "first");
  assert.equal(await client.sendMessage("read", "second"), "second");
  gate.resolve();
  assert.equal(await first, "first");
});

test("wallet errors retain their type, code and cause across the page bridge", async t => {
  const { client, bridge } = setup(t);
  bridge.onMessage("read", () => {
    const error = new TypeError("Invalid input", { cause: new RangeError("Outside range") });
    error.code = 400;
    error.related = error;
    throw error;
  });
  await assert.rejects(client.sendMessage("read", {}), error => {
    assert.ok(error instanceof TypeError);
    assert.ok(error.cause instanceof RangeError);
    assert.equal(error.code, 400);
    assert.equal(error.related, "[Circular]");
    return true;
  });
});

test("window messaging ignores other origins and cleans up aborted calls", async t => {
  const { client, bridge, dispatch } = setup(t);
  let calls = 0;
  const unsubscribe = bridge.onMessage("read", () => ++calls);
  dispatch({ type: "@webext-core/messaging/window", namespace,
    message: { type: "read", id: 1, timestamp: Date.now() } }, "https://unrelated.test");
  assert.equal(calls, 0);
  unsubscribe();
  const controller = new AbortController();
  const pending = client.sendMessage("read", {}, location.origin, controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  bridge.onMessage("read", () => ++calls);
  assert.equal(await client.sendMessage("read", {}), 1);
});
