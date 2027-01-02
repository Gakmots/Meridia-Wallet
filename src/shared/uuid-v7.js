const byteStrings = Array.from({ length: 256 }, (_, value) => value.toString(16).padStart(2, "0"));
const randomBytes = new Uint8Array(16);

let fillRandom;
let lastTimestamp = -Infinity;
let sequence = 0;

export function createUuidV7(_options, output, offset = 0) {
  const timestamp = Date.now();
  if (!fillRandom) {
    if (!globalThis.crypto?.getRandomValues) {
      throw new Error("crypto.getRandomValues() not supported. See https://github.com/uuidjs/uuid#getrandomvalues-not-supported");
    }
    fillRandom = globalThis.crypto.getRandomValues.bind(globalThis.crypto);
  }
  fillRandom(randomBytes);

  if (timestamp > lastTimestamp) {
    sequence = randomBytes[6] << 23 | randomBytes[7] << 16 | randomBytes[8] << 8 | randomBytes[9];
    lastTimestamp = timestamp;
  } else {
    sequence = (sequence + 1) | 0;
    if (sequence === 0) lastTimestamp++;
  }

  const id = output ?? new Uint8Array(16);
  const start = output ? offset : 0;
  if (start < 0 || start + 16 > id.length) {
    throw new RangeError(`UUID byte range ${start}:${start + 15} is out of buffer bounds`);
  }

  for (let index = 0; index < 6; index++) {
    id[start + index] = (lastTimestamp / 256 ** (5 - index)) & 0xff;
  }
  id[start + 6] = 0x70 | (sequence >>> 28);
  id[start + 7] = (sequence >>> 20) & 0xff;
  id[start + 8] = 0x80 | ((sequence >>> 14) & 0x3f);
  id[start + 9] = (sequence >>> 6) & 0xff;
  id[start + 10] = ((sequence << 2) & 0xff) | (randomBytes[10] & 3);
  for (let index = 11; index < 16; index++) id[start + index] = randomBytes[index];

  const digits = Array.from({ length: 16 }, (_, index) => byteStrings[id[start + index]]).join("");
  return [digits.slice(0, 8), digits.slice(8, 12), digits.slice(12, 16), digits.slice(16, 20), digits.slice(20)].join("-");
}
