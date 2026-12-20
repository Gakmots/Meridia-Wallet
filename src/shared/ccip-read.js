// CCIP Read (EIP-3668) gateway resolution with the wallet's existing RPC and ABI helpers.
export const offchainLookupSignature = "0x556f1830";

const offchainLookupAbiItem = {
  name: "OffchainLookup",
  type: "error",
  inputs: [
    { name: "sender", type: "address" },
    { name: "urls", type: "string[]" },
    { name: "callData", type: "bytes" },
    { name: "callbackFunction", type: "bytes4" },
    { name: "extraData", type: "bytes" },
  ],
};

export function createOffchainLookup({
  BaseError,
  HttpRequestError,
  redactUrl,
  stringify,
  decodeErrorResult,
  isAddressEqual,
  batchGatewayMarker,
  resolveBatchGateway,
  call,
  concat,
  encodeAbiParameters,
  abortError,
  isAbortError,
  isHex,
}) {
  class OffchainLookupError extends BaseError {
    constructor({ callbackSelector, cause, data, extraData, sender, urls }) {
      super(cause.shortMessage || "An error occurred while fetching for an offchain result.", {
        cause,
        metaMessages: [
          ...(cause.metaMessages || []),
          cause.metaMessages?.length ? "" : [],
          "Offchain Gateway Call:",
          urls && ["  Gateway URL(s):", ...urls.map(url => `    ${redactUrl(url)}`)],
          `  Sender: ${sender}`,
          `  Data: ${data}`,
          `  Callback selector: ${callbackSelector}`,
          `  Extra data: ${extraData}`,
        ].flat(),
        name: "OffchainLookupError",
      });
    }
  }

  class OffchainLookupResponseMalformedError extends BaseError {
    constructor({ result, url }) {
      super("Offchain gateway response is malformed. Response data must be a hex value.", {
        metaMessages: [`Gateway URL: ${redactUrl(url)}`, `Response: ${stringify(result)}`],
        name: "OffchainLookupResponseMalformedError",
      });
    }
  }

  class OffchainLookupSenderMismatchError extends BaseError {
    constructor({ sender, to }) {
      super("Reverted sender address does not match target contract address (`to`).", {
        metaMessages: [`Contract address: ${to}`, `OffchainLookup sender address: ${sender}`],
        name: "OffchainLookupSenderMismatchError",
      });
    }
  }

  async function requestGateway({ data, requestOptions, sender, urls }) {
    let lastError = new Error("An unknown error occurred.");
    for (let index = 0; index < urls.length; index++) {
      if (requestOptions?.signal?.aborted) throw abortError(requestOptions.signal);
      const url = urls[index];
      const method = url.includes("{data}") ? "GET" : "POST";
      const body = method === "POST" ? { data, sender } : undefined;
      const headers = method === "POST" ? { "Content-Type": "application/json" } : {};
      try {
        const response = await fetch(url.replace("{sender}", sender.toLowerCase()).replace("{data}", data), {
          body: JSON.stringify(body),
          headers,
          method,
          ...(requestOptions?.signal ? { signal: requestOptions.signal } : {}),
        });
        const result = response.headers.get("Content-Type")?.startsWith("application/json")
          ? (await response.json()).data
          : await response.text();
        if (!response.ok) {
          lastError = new HttpRequestError({
            body,
            details: result?.error ? stringify(result.error) : response.statusText,
            headers: response.headers,
            status: response.status,
            url,
          });
          continue;
        }
        if (!isHex(result)) {
          lastError = new OffchainLookupResponseMalformedError({ result, url });
          continue;
        }
        return result;
      } catch (error) {
        if (requestOptions?.signal?.aborted) throw abortError(requestOptions.signal);
        if (isAbortError(error)) throw error;
        lastError = new HttpRequestError({ body, details: error.message, url });
      }
    }
    throw lastError;
  }

  return async function offchainLookup(client, { blockNumber, blockTag, data, requestOptions, to }) {
    const { args } = decodeErrorResult({ data, abi: [offchainLookupAbiItem] });
    const [sender, urls, callData, callbackSelector, extraData] = args;
    const { ccipRead } = client;
    const request = ccipRead && typeof ccipRead?.request === "function" ? ccipRead.request : requestGateway;

    try {
      if (!isAddressEqual(to, sender)) throw new OffchainLookupSenderMismatchError({ sender, to });
      const result = urls.includes(batchGatewayMarker)
        ? await resolveBatchGateway({
          data: callData,
          ccipRequest: parameters => request({ ...parameters, requestOptions }),
        })
        : await request({ data: callData, requestOptions, sender, urls });
      const response = await call(client, {
        blockNumber,
        blockTag,
        data: concat([callbackSelector, encodeAbiParameters([{ type: "bytes" }, { type: "bytes" }], [result, extraData])]),
        requestOptions,
        to,
      });
      return response.data;
    } catch (error) {
      if (requestOptions?.signal?.aborted) throw abortError(requestOptions.signal);
      if (isAbortError(error)) throw error;
      throw new OffchainLookupError({
        callbackSelector, cause: error, data, extraData, sender, urls,
      });
    }
  };
}
