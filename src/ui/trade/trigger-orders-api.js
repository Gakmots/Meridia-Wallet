const TIMEOUT_MS = 30_000;

export function createTriggerOrdersApi(http) {
  function request(method, route, options, token) {
    const headers = token === undefined ? undefined : { Authorization: `Bearer ${token}` };
    return http[method](`trigger/v2/${route}`, { ...options, headers, timeout: TIMEOUT_MS }).json();
  }

  function history(route, filters, token, signal) {
    const searchParams = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined));
    return request("get", route, { searchParams, signal }, token);
  }

  return {
    async authChallenge(json) {
      const reply = await request("post", "auth/challenge", { json });
      if (reply?.type !== json.type) throw new Error("Unexpected trigger authentication challenge type");
      const payload = reply.type === "message" ? reply.challenge : reply.transaction;
      if (typeof payload !== "string" || payload.length === 0) throw new Error("Invalid trigger authentication challenge payload");
      return reply;
    },
    async authVerify(json) {
      return request("post", "auth/verify", { json });
    },
    async checkVault(token) {
      return request("get", "vault", {}, token);
    },
    async registerVault(token) {
      return request("get", "vault/register", {}, token);
    },
    async craftDeposit(json, token) {
      return request("post", "deposit/craft", { json }, token);
    },
    async createOrder(json, token) {
      return request("post", "orders/price", { json }, token);
    },
    async updateOrder(id, json, token) {
      return request("patch", `orders/price/${id}`, { json }, token);
    },
    async checkMints({ orderType, inputMint, outputMint, triggerMint }, signal) {
      const searchParams = new URLSearchParams({ orderType, inputMint, outputMint });
      if (triggerMint) searchParams.set("triggerMint", triggerMint);
      return request("get", "orders/check-mints", { searchParams, signal });
    },
    async orderHistory(filters, token, signal) {
      return history("orders/history", filters, token, signal);
    },
    async initiateCancel(id, token) {
      return request("post", `orders/price/cancel/${id}`, {}, token);
    },
    async confirmCancel(id, json, token) {
      return request("post", `orders/price/confirm-cancel/${id}`, { json }, token);
    },
    async createDcaOrder(json, token) {
      return request("post", "orders/dca", { json }, token);
    },
    async dcaOrderHistory(filters, token, signal) {
      return history("orders/history/dca", filters, token, signal);
    },
    async initiateDcaCancel(id, token) {
      return request("post", `orders/dca/cancel/${id}`, {}, token);
    },
    async confirmDcaCancel(id, json, token) {
      return request("post", `orders/dca/confirm-cancel/${id}`, { json }, token);
    },
  };
}
