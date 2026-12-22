import { getCompiledTransactionMessageDecoder, getTransactionDecoder } from "../../shared/solana-kit.js";
import { parseSignInMessage } from "../wallet/sign-in-message.js";

const transactionDecoder = getTransactionDecoder();
const messageDecoder = getCompiledTransactionMessageDecoder();

function parseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function validVersionOneInstructions(message) {
  const accountCount = message.staticAccounts.length;
  const { instructionHeaders, instructionPayloads } = message;
  if (message.numStaticAccounts !== accountCount
    || message.numInstructions !== instructionHeaders.length
    || instructionHeaders.length !== instructionPayloads.length) return false;

  return instructionHeaders.every((header, index) => {
    const payload = instructionPayloads[index];
    return header.programAccountIndex < accountCount
      && header.numInstructionAccounts === payload.instructionAccountIndices.length
      && header.numInstructionDataBytes === payload.instructionData.length
      && payload.instructionAccountIndices.every(accountIndex => accountIndex < accountCount);
  });
}

function isTransactionMessage(bytes) {
  try {
    const message = messageDecoder.decode(bytes);
    const { header, staticAccounts } = message;
    const { numSignerAccounts, numReadonlySignerAccounts, numReadonlyNonSignerAccounts } = header;
    if (numSignerAccounts === 0 || numSignerAccounts > staticAccounts.length
      || numReadonlySignerAccounts > numSignerAccounts
      || numReadonlyNonSignerAccounts > staticAccounts.length - numSignerAccounts) return false;

    if (message.version === 1) return validVersionOneInstructions(message);
    const lookupCount = message.version === "legacy" ? 0 : (message.addressTableLookups ?? []).reduce(
      (total, lookup) => total + lookup.writableIndexes.length + lookup.readonlyIndexes.length, 0,
    );
    const accountCount = staticAccounts.length + lookupCount;
    return message.instructions.every(instruction => instruction.programAddressIndex < accountCount
      && (instruction.accountIndices ?? []).every(index => index < accountCount));
  } catch {
    return false;
  }
}

function isWireTransaction(bytes) {
  try {
    return isTransactionMessage(new Uint8Array(transactionDecoder.decode(bytes).messageBytes));
  } catch {
    return false;
  }
}

export const MessageValidation = {
  assertDoesNotContainTransactionPayload(bytes) {
    if (isWireTransaction(bytes) || isTransactionMessage(bytes)) {
      throw new Error("You cannot sign solana transactions using sign message");
    }
  },

  getSiwsMismatch(bytes, origin) {
    const text = new TextDecoder().decode(bytes).replace(/\r\n/g, "\n");
    // Normalize excess blank separators for claims checking while preserving the signed bytes.
    const message = parseSignInMessage(text.replace(/\n{3,}(?=URI: )/g, "\n\n"));
    if (!message) return;

    const sender = parseUrl(origin);
    const wrongDomain = message.domain !== sender?.host;
    const messageUri = message.uri === undefined ? undefined : parseUrl(message.uri);
    const wrongUri = messageUri !== undefined && (sender === null || messageUri?.origin !== sender.origin);
    if (wrongDomain || wrongUri) return { ...(wrongDomain && { domain: true }), ...(wrongUri && { uri: true }) };
  },
};
