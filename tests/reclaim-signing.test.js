import assert from "node:assert/strict";
import test from "node:test";
import { PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { Encoding } from "../src/shared/solana-encoding.js";
import { signHardwareReclaims } from "../src/ui/portfolio/reclaim-signing.js";

const signer = new PublicKey(new Uint8Array(32).fill(1));
const accounts = [2, 3].map(byte => new PublicKey(new Uint8Array(32).fill(byte)));

function makeTransaction(account, requestId) {
  const transaction = new Transaction({ feePayer: signer, recentBlockhash: "11111111111111111111111111111111" });
  transaction.add(SystemProgram.transfer({ fromPubkey: signer, toPubkey: account, lamports: 1 }));
  const bytes = transaction.serialize({ requireAllSignatures: false });
  return { transaction: Encoding.marshalBase64(bytes), requestId };
}

test("hardware reclaim signs reviewed transactions sequentially and stops before signing unmatched accounts", async () => {
  const calls = [];
  const transactions = accounts.map((account, index) => makeTransaction(account, `request-${index}`));
  const quote = { transactions, accounts: accounts.map(account => ({ account: account.toBase58() })) };
  const options = {
    quote, cacheDeadline: performance.now() + 2000,
    async sign(transaction, prepared) {
      calls.push(["sign", transaction.requestId, prepared]);
      return { signedTransaction: "signed", lastValidBlockHeight: 1 };
    },
    async execute(request) {
      calls.push(["execute", request]);
      return { code: 0, signature: request.requestId };
    },
    onSignature: signature => calls.push(["signature", signature]),
    onProgress: count => calls.push(["progress", count]),
  };

  await signHardwareReclaims(options);
  assert.deepEqual(calls, [
    ["sign", "request-0", false], ["execute", { requestId: "request-0", signedTransaction: "signed", lastValidBlockHeight: 1 }],
    ["signature", "request-0"], ["progress", 1],
    ["sign", "request-1", true], ["execute", { requestId: "request-1", signedTransaction: "signed", lastValidBlockHeight: 1 }],
    ["signature", "request-1"], ["progress", 2],
  ]);

  calls.length = 0;
  await assert.rejects(signHardwareReclaims({ ...options, quote: { ...quote, accounts: quote.accounts.slice(1) } }), /match the reviewed accounts/);
  assert.deepEqual(calls, []);
});
