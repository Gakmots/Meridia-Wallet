import assert from "node:assert/strict";
import test from "node:test";
import { createOffchainLookup, offchainLookupSignature } from "../src/shared/ccip-read.js";

const sender = "0xABCD";
const callData = "0x1234";
const callbackSelector = "0xabcdef01";
const extraData = "0x5678";
const batchGatewayMarker = "x-batch-gateway:true";

class BaseError extends Error {
  constructor(message, options) {
    super(message, { cause: options.cause });
    this.name = options.name;
    this.metaMessages = options.metaMessages;
  }
}

function lookup({ gateways, ...overrides }) {
  return createOffchainLookup({
    BaseError,
    HttpRequestError: class extends Error {},
    redactUrl: String,
    stringify: JSON.stringify,
    decodeErrorResult: () => ({ args: [sender, gateways, callData, callbackSelector, extraData] }),
    isAddressEqual: (left, right) => left.toLowerCase() === right.toLowerCase(),
    batchGatewayMarker,
    concat: parts => parts.join("|"),
    encodeAbiParameters: (types, values) => {
      assert.deepEqual(types, [{ type: "bytes" }, { type: "bytes" }]);
      return values.join("|");
    },
    abortError: signal => signal.reason,
    isAbortError: error => error.name === "AbortError",
    isHex: value => typeof value === "string" && /^0x[0-9a-f]*$/i.test(value),
    ...overrides,
  });
}

test("CCIP Read tries GET then POST and preserves the callback arguments", async t => {
  const targets = [
    "https://first.example/{sender}/{data}",
    "https://second.example/{sender}",
  ];
  const fetch = t.mock.method(globalThis, "fetch", async url => url.includes("first.")
    ? Response.json({ data: "malformed" })
    : Response.json({ data: "0xcafe" }));
  const client = {};
  const requestOptions = { signal: new AbortController().signal };
  const run = lookup({
    gateways: targets,
    call: async (receivedClient, request) => {
      assert.equal(receivedClient, client);
      assert.deepEqual(request, {
        blockNumber: 20n, blockTag: "latest", data: `${callbackSelector}|0xcafe|${extraData}`,
        requestOptions, to: sender,
      });
      return { data: "0xbeef" };
    },
  });

  assert.equal(await run(client, {
    blockNumber: 20n, blockTag: "latest", data: offchainLookupSignature, requestOptions, to: sender,
  }), "0xbeef");

  assert.deepEqual(fetch.mock.calls.map(({ arguments: args }) => args), [
    ["https://first.example/0xabcd/0x1234", {
      body: undefined, headers: {}, method: "GET", signal: requestOptions.signal,
    }],
    ["https://second.example/0xabcd", {
      body: JSON.stringify({ data: callData, sender }), headers: { "Content-Type": "application/json" },
      method: "POST", signal: requestOptions.signal,
    }],
  ]);
});

test("CCIP Read uses the client's batch gateway callback and propagates aborts", async t => {
  const requestOptions = { signal: new AbortController().signal };
  const request = t.mock.fn(async parameters => {
    assert.deepEqual(parameters, { data: callData, requestOptions });
    throw new DOMException("Fixture cancelled", "AbortError");
  });
  const run = lookup({
    gateways: [batchGatewayMarker],
    resolveBatchGateway: ({ data, ccipRequest }) => ccipRequest({ data }),
    call: () => assert.fail("An aborted gateway must not invoke the callback"),
  });
  await assert.rejects(run({ ccipRead: { request } }, {
    data: offchainLookupSignature, to: sender, requestOptions,
  }), { name: "AbortError", message: "Fixture cancelled" });
  assert.equal(request.mock.callCount(), 1);
});

test("CCIP Read rejects a mismatched sender before a gateway call", async t => {
  const request = t.mock.fn(() => assert.fail("A mismatched sender must not reach the gateway"));
  const run = lookup({ gateways: ["https://gateway.example/{data}"] });
  await assert.rejects(run({ ccipRead: { request } }, {
    data: offchainLookupSignature, to: "0xFFFF",
  }), error => {
    assert.equal(error.name, "OffchainLookupError");
    assert.equal(error.cause.name, "OffchainLookupSenderMismatchError");
    return true;
  });
  assert.equal(request.mock.callCount(), 0);
});
