import { HTTPError } from "./http.js";

const clientHeader = { "x-client-platform": "jupiter.extension" };
const widgetHeader = { "x-client-platform": "jupiter.extension.widget" };

export function createSwapApi(http) {
  return {
    widgetHeader,
    async getOrder(searchParams, signal, headers) {
      try {
        return await http.get("swap/v2/order", {
          searchParams, signal, retry: 0, headers: { ...clientHeader, ...headers },
        }).json();
      } catch (error) {
        if (error instanceof HTTPError) {
          const reply = await error.response.json().catch(() => null);
          if (typeof reply?.error === "string") return reply;
        }
        throw error;
      }
    },
    async getRouters() {
      return http.get("swap/v2/order/routers").json();
    },
    async postExecute(json, headers) {
      return http.post("swap/v2/execute", { json, retry: 0, headers: { ...clientHeader, ...headers } }).json();
    },
  };
}
