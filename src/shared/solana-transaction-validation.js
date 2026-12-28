import { equalBytes } from "./byte-comparison.js";

const LEGACY_OR_V0_MAX_BYTES = 1232;
const V1_MAX_BYTES = 4096;
const V1_MAX_STATIC_ACCOUNTS = 64;
const V1_MAX_SIGNERS = 12;
const V0_MAX_ACCOUNTS = 256;
const MAX_INSTRUCTIONS = 64;
const SIGNATURE_LENGTH = 64;
const VERSION_BIT = 0x80;
const VERSION_MASK = 0x7f;

const PRIORITY_FEE_BITS = 0b00011;
const COMPUTE_UNIT_LIMIT_BIT = 0b00100;
const LOADED_ACCOUNTS_LIMIT_BIT = 0b01000;
const HEAP_SIZE_BIT = 0b10000;
const RESOURCE_CONFIG_BITS = 0b11111;

class TransactionValidationError extends Error {
  name = "TransactionValidationError";

  constructor(reason) {
    super(`Invalid Solana transaction: ${reason}`);
    this.reason = reason;
  }
}

function rejectTransaction(reason) {
  throw new TransactionValidationError(reason);
}

function readWireVersion(bytes) {
  if (bytes.length === 0) return "legacy";
  if ((bytes[0] & VERSION_BIT) !== 0) return bytes[0] & VERSION_MASK;

  let signatureCount = 0;
  let offset = 0;
  for (; offset < Math.min(bytes.length, 3);) {
    const byte = bytes[offset++];
    signatureCount |= (byte & VERSION_MASK) << ((offset - 1) * 7);
    if ((byte & VERSION_BIT) === 0) break;
  }
  const prefix = bytes[offset + signatureCount * SIGNATURE_LENGTH];
  return prefix !== undefined && (prefix & VERSION_BIT) !== 0 ? prefix & VERSION_MASK : "legacy";
}

function countLookupAccounts(message) {
  if (message.version !== 0) return 0;
  return (message.addressTableLookups ?? []).reduce(
    (count, lookup) => count + lookup.writableIndexes.length + lookup.readonlyIndexes.length, 0,
  );
}

function validateAccountLayout(message) {
  const { header, staticAccounts, version } = message;
  const { numSignerAccounts, numReadonlySignerAccounts, numReadonlyNonSignerAccounts } = header;
  if (numSignerAccounts === 0 || numSignerAccounts > staticAccounts.length
    || numReadonlySignerAccounts >= numSignerAccounts
    || numReadonlyNonSignerAccounts > staticAccounts.length - numSignerAccounts) {
    rejectTransaction("invalid-account-layout");
  }
  if (version === 0) {
    const hasEmptyLookup = message.addressTableLookups?.some(
      lookup => lookup.writableIndexes.length + lookup.readonlyIndexes.length === 0,
    );
    if (hasEmptyLookup || staticAccounts.length + countLookupAccounts(message) > V0_MAX_ACCOUNTS) {
      rejectTransaction("invalid-account-layout");
    }
  }
  if (version === 1) {
    if (message.numStaticAccounts !== staticAccounts.length || staticAccounts.length > V1_MAX_STATIC_ACCOUNTS
      || numSignerAccounts > V1_MAX_SIGNERS) rejectTransaction("invalid-account-layout");
    if (new Set(staticAccounts).size !== staticAccounts.length) rejectTransaction("duplicate-account");
  }
}

function resolveInstruction(staticAccounts, programIndex, accountIndexes, data) {
  return Object.freeze({
    programId: staticAccounts[programIndex],
    accountAddresses: Object.freeze(accountIndexes.map(index => staticAccounts[index])),
    data,
  });
}

function getInstructions(message) {
  const { staticAccounts } = message;
  if (message.version === 1) {
    const { numInstructions, instructionHeaders, instructionPayloads } = message;
    if (numInstructions !== instructionHeaders.length || instructionHeaders.length !== instructionPayloads.length
      || numInstructions > MAX_INSTRUCTIONS) rejectTransaction("invalid-instruction-layout");

    return Object.freeze(instructionHeaders.map((header, index) => {
      const payload = instructionPayloads[index];
      const { programAccountIndex, numInstructionAccounts, numInstructionDataBytes } = header;
      if (!payload || programAccountIndex === 0 || programAccountIndex >= staticAccounts.length
        || numInstructionAccounts !== payload.instructionAccountIndices.length
        || numInstructionDataBytes !== payload.instructionData.length
        || payload.instructionAccountIndices.some(accountIndex => accountIndex >= staticAccounts.length)) {
        rejectTransaction("invalid-instruction-layout");
      }
      return resolveInstruction(staticAccounts, programAccountIndex, payload.instructionAccountIndices, payload.instructionData);
    }));
  }

  const totalAccounts = staticAccounts.length + countLookupAccounts(message);
  if (message.instructions.length > MAX_INSTRUCTIONS) rejectTransaction("invalid-instruction-layout");
  return Object.freeze(message.instructions.map(({ programAddressIndex, accountIndices, data }) => {
    const indexes = accountIndices ?? [];
    if (programAddressIndex === 0 || programAddressIndex >= staticAccounts.length
      || indexes.some(index => index >= totalAccounts)) rejectTransaction("invalid-instruction-layout");
    return resolveInstruction(staticAccounts, programAddressIndex, indexes, data);
  }));
}

function getV1ResourceConfig({ configMask, configValues }) {
  const feeBits = configMask & PRIORITY_FEE_BITS;
  if ((configMask & ~RESOURCE_CONFIG_BITS) !== 0 || (feeBits !== 0 && feeBits !== PRIORITY_FEE_BITS)) {
    rejectTransaction("invalid-resource-config");
  }

  let index = 0;
  function readValue(kind) {
    const item = configValues[index++];
    if (!item || item.kind !== kind) rejectTransaction("invalid-resource-config");
    return item.value;
  }

  const priorityFeeLamports = feeBits === PRIORITY_FEE_BITS ? readValue("u64") : undefined;
  const computeUnitLimit = (configMask & COMPUTE_UNIT_LIMIT_BIT) !== 0 ? readValue("u32") : undefined;
  const loadedAccountsDataSizeLimit = (configMask & LOADED_ACCOUNTS_LIMIT_BIT) !== 0 ? readValue("u32") : undefined;
  const heapSize = (configMask & HEAP_SIZE_BIT) !== 0 ? readValue("u32") : undefined;
  if (index !== configValues.length) rejectTransaction("invalid-resource-config");
  if (computeUnitLimit === undefined || computeUnitLimit === 0) rejectTransaction("zero-compute-unit-limit");
  if (loadedAccountsDataSizeLimit === undefined || loadedAccountsDataSizeLimit === 0) {
    rejectTransaction("zero-loaded-accounts-data-size-limit");
  }
  if (heapSize !== undefined && (heapSize < 32 * 1024 || heapSize > 256 * 1024 || heapSize % 1024 !== 0)) {
    rejectTransaction("invalid-resource-config");
  }
  return Object.freeze({
    computeUnitLimit,
    loadedAccountsDataSizeLimit,
    ...(heapSize === undefined ? {} : { heapSize }),
    ...(priorityFeeLamports === undefined ? {} : { priorityFeeLamports }),
  });
}

function isSupportedVersion(version) {
  return version === "legacy" || version === 0 || version === 1;
}

export function createSolanaTransactionValidator({
  decodeBase64, transactionDecoder, transactionEncoder, messageDecoder, messageEncoder, getTransactionSizeLimit,
}) {
  function transactionBytes(input) {
    if (typeof input === "string") {
      try {
        return decodeBase64(input);
      } catch {
        rejectTransaction("decode-failed");
      }
    }
    if (ArrayBuffer.isView(input) && Object.prototype.toString.call(input) === "[object Uint8Array]") return input;
    rejectTransaction("decode-failed");
  }

  return class SolanaTransaction {
    static validate(input, requiredSigner) {
      const bytes = transactionBytes(input);
      const wireVersion = readWireVersion(bytes);
      if (!isSupportedVersion(wireVersion)) rejectTransaction("unsupported-version");
      if (bytes.length > (wireVersion === 1 ? V1_MAX_BYTES : LEGACY_OR_V0_MAX_BYTES)) rejectTransaction("oversized");

      let transaction;
      let message;
      try {
        transaction = transactionDecoder.decode(bytes);
        message = messageDecoder.decode(transaction.messageBytes);
        if (!equalBytes(messageEncoder.encode(message), transaction.messageBytes)
          || !equalBytes(transactionEncoder.encode(transaction), bytes)) rejectTransaction("decode-failed");
      } catch (error) {
        if (error instanceof TransactionValidationError) throw error;
        rejectTransaction("decode-failed");
      }

      const { version } = message;
      if (!isSupportedVersion(version)) rejectTransaction("unsupported-version");
      if (bytes.length > getTransactionSizeLimit(transaction)) rejectTransaction("oversized");
      if (version !== wireVersion) rejectTransaction("decode-failed");
      validateAccountLayout(message);

      const signerAddresses = Object.freeze(message.staticAccounts.slice(0, message.header.numSignerAccounts));
      if (version === 1) {
        const signatureBytes = signerAddresses.length * SIGNATURE_LENGTH;
        if (bytes.length !== transaction.messageBytes.length + signatureBytes ||
            Object.keys(transaction.signatures).length !== signerAddresses.length ||
            signerAddresses.some(address => !Object.hasOwn(transaction.signatures, address))) {
          rejectTransaction("invalid-signature-layout");
        }
      }
      if (requiredSigner && !signerAddresses.includes(requiredSigner)) rejectTransaction("signer-not-required");

      const instructions = getInstructions(message);
      return Object.freeze({
        version,
        messageBytes: new Uint8Array(transaction.messageBytes),
        signatures: transaction.signatures,
        signerAddresses,
        instructions,
        compiledMessage: message,
        ...(version === 1 ? { v1Config: getV1ResourceConfig(message) } : {}),
      });
    }
  };
}
