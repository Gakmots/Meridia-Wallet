import { t } from "../i18n/index.js";
import { Encoding } from "../../shared/solana-encoding.js";
import { getTransactionDecoder } from "../../shared/solana-kit.js";
import { HTTPError, TimeoutError } from "../../shared/http.js";

function transactionSignature(signedTransaction) {
  try {
    const { signatures } = getTransactionDecoder().decode(Encoding.unmarshalBase64(signedTransaction));
    const [feePayerSignature] = Object.values(signatures);
    if (feePayerSignature?.some(Boolean)) return Encoding.marshalBase58(feePayerSignature);
  } catch {
    // Partially signed RFQ transactions may only get their final signature from the server.
  }
}

function ambiguousTransport(error) {
  return error instanceof HTTPError
    ? error.response.status >= 500 || error.response.status === 408
    : error instanceof TimeoutError || error instanceof TypeError || error instanceof SyntaxError;
}

export class UncertainTransactionError extends Error {
  constructor(signature) {
    super(signature
      ? t`Transaction status is unknown. Check signature ${signature} before trying again.`
      : t("Transaction status is unknown. Check your wallet activity before trying again."));
    this.signature = signature;
  }
}

export async function executeSignedTransaction(execute, request, { headers, uncertainCodes = [] } = {}) {
  // A recovery call must use the original order and signed bytes.
  const body = Object.freeze({ ...request });
  let signature;
  async function attempt() {
    try {
      const reply = await execute(body, headers);
      if (reply?.signature) signature = reply.signature;
      if (Number.isInteger(reply?.code) && !uncertainCodes.includes(reply.code)) return reply;
    } catch (error) {
      if (error instanceof HTTPError && error.response.status < 500) {
        const reply = await error.response.clone().json().catch(() => null);
        if (reply?.signature) signature = reply.signature;
        if (Number.isInteger(reply?.code) && reply.code !== 0 && !uncertainCodes.includes(reply.code)) return reply;
        if (uncertainCodes.includes(reply?.code)) return;
      }
      if (!ambiguousTransport(error)) throw error;
    }
  }

  const result = await attempt();
  if (result) return result;

  // Only a verified result for the existing order can resolve an ambiguous first reply.
  const recovered = await attempt().catch(() => undefined);
  if (recovered?.code === 0 || (recovered && recovered.code > 0)) return recovered;
  throw new UncertainTransactionError(signature ?? transactionSignature(body.signedTransaction));
}
