import assert from "node:assert/strict";
import { test } from "node:test";
import { createUuidV7 } from "../src/shared/uuid-v7.js";

test("the returned string matches the bytes written at a non-zero offset", () => {
  const output = new Uint8Array(20).fill(0xaa);
  const id = createUuidV7(undefined, output, 4);
  const written = [...output.slice(4)]
    .map(byte => byte.toString(16).padStart(2, "0")).join("");
  assert.equal(id.replaceAll("-", ""), written);
  assert.deepEqual([...output.slice(0, 4)], [0xaa, 0xaa, 0xaa, 0xaa]);
});
