const systemProgram = "11111111111111111111111111111111";
const advanceNonceInstruction = 4;

export function isDurableNonce({ instructions: [first] }) {
  return first?.programId === systemProgram && first.data?.[0] === advanceNonceInstruction;
}

export function isDurableNonceTransaction(validator, transaction) {
  try {
    return isDurableNonce(validator.validate(transaction));
  } catch {
    return false;
  }
}
