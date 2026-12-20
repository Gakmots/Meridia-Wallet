const POCKET_UNIVERSE_DESTINATIONS = new Set([
  "FY5hys2oTKTK43tobKL4EV3UDrUKrLC1kdcLeaZdumTx",
  "9oV7UamtqQEnejMgPvWfCuuiLEgahPb5kqbDaftNqwrn",
]);
const SYSTEM_PROGRAM = "11111111111111111111111111111111";
const TOKEN_PROGRAM = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL";

function isTransferToPocketUniverse(transaction) {
  for (const instruction of transaction.instructions) {
    const addresses = instruction.accountAddresses;
    if (instruction.programId === SYSTEM_PROGRAM && instruction.data?.[0] === 2 && addresses.length >= 2) {
      const destination = addresses[1];
      if (destination && POCKET_UNIVERSE_DESTINATIONS.has(destination)) return true;
    }
    if (instruction.programId === TOKEN_PROGRAM && addresses.length >= 3) {
      const destination = addresses[2];
      if (destination && POCKET_UNIVERSE_DESTINATIONS.has(destination)) return true;
    }
  }
  return false;
}

export function createTransactionRequestPolicy(validateTransaction) {
  return {
    sanitise(request, signerAddress) {
      const validated = request.transactions.map(transaction => validateTransaction(transaction, signerAddress));
      if (request.skipApproval) return validated;

      const requestedTransactions = [];
      const validatedTransactions = [];
      validated.forEach((transaction, index) => {
        if (isTransferToPocketUniverse(transaction)) return;
        requestedTransactions.push(request.transactions[index]);
        validatedTransactions.push(transaction);
      });
      request.transactions = requestedTransactions;
      return Object.freeze(validatedTransactions);
    },
  };
}
