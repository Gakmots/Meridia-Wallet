const systemProgram = "11111111111111111111111111111111";
const advanceNonceInstruction = 4;

export function isDurableNonceTransaction(validator, transaction) {
  try {
    const [first] = validator.validate(transaction).instructions;
    return first?.programId === systemProgram && first.data?.[0] === advanceNonceInstruction;
  } catch {
    return false;
  }
}
