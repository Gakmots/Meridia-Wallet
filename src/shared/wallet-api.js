export function validScanReportId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

const DEPOSIT_API_TIMEOUT = 35_000;

function validateHoldings(reply) {
  if (!reply || !Number.isFinite(reply.totalValue) || !Array.isArray(reply.tokens)) {
    throw new Error("Invalid holdings response");
  }
}

function validateWalletPositions(reply) {
  if (!reply || !Number.isFinite(reply.totalValue) || !Array.isArray(reply.platforms) || !Array.isArray(reply.airdrops)
    || typeof reply.allFetchersSucceeded !== "boolean") {
    throw new Error("Invalid positions response");
  }
}

function validatePnlCalendar(reply) {
  if (!reply || !Array.isArray(reply.days)) throw new Error("Invalid pnl calendar response");
}

export function createWalletApi({ http, HttpError, isBlockhash }) {
  return class WalletApi {
    static #endpoint = "https://wallet-api.jup.ag";

    static async getLatestBlockhash() {
      const reply = await http.get(`${this.#endpoint}/v1/blockhash`, {
        cache: "no-store",
        retry: 0
      }).json();
      if (!reply || typeof reply.blockhash !== "string" || !isBlockhash(reply.blockhash) ||
          typeof reply.lastValidBlockHeight !== "string" || !/^(0|[1-9]\d*)$/.test(reply.lastValidBlockHeight)) {
        throw new Error("Invalid blockhash response");
      }
      return reply;
    }

    static async simulateTransaction(request) {
      return http.post(`${this.#endpoint}/v1/simulate`, {
        json: request
      }).json();
    }

    static async getAddressesExistence(addresses) {
      return http.get(`${this.#endpoint}/v1/existence`, {
        searchParams: {
          addresses: addresses.join(",")
        }
      }).json();
    }

    static async getHoldings(address, options) {
      const reply = await http.get(`${this.#endpoint}/v2/portfolio/holdings/${address}`, {
        searchParams: {
          include: "reclaimableLamports,aggregateBalances,reclaimActions"
        },
        ...options
      }).json();
      validateHoldings(reply);
      return reply;
    }

    static async getNfts({
      address,
      page = 1,
      limit = 30
    }) {
      return http.get(`${this.#endpoint}/v2/portfolio/nft/${address}`, {
        searchParams: {
          page,
          limit
        }
      }).json();
    }

    static async getNftAsset(assetId) {
      return http.get(`${this.#endpoint}/v2/portfolio/nft/asset/${assetId}`).json();
    }

    static async getPositions(address, options) {
      const reply = await http.get(`${this.#endpoint}/v2/portfolio/positions/${address}`, {
        searchParams: {
          include: "walletTokens"
        },
        ...options
      }).json();
      validateWalletPositions(reply);
      return reply;
    }

    static async getNetWorthHistory(address, range) {
      const reply = await http.get(`${this.#endpoint}/v2/portfolio/histories/${address}`, {
        searchParams: {
          range
        },
        retry: 0
      }).json();
      if (!Array.isArray(reply?.points)) throw new Error("Invalid net worth history response");
      return reply;
    }

    static async getTransactions(address, pagination) {
      return http.get(`${this.#endpoint}/v1/transactions/${address}`, {
        searchParams: pagination.type === "older" ? {
          before: pagination.before
        } : pagination.type === "latestWithRecipients" ? {
          recipients: 1,
          ...(pagination.after ? {
            recipientsAfter: pagination.after
          } : {})
        } : {},
        timeout: 2e4
      }).json();
    }

    static async reportFalsePositive(reportId) {
      if (!validScanReportId(reportId)) throw new Error("Invalid scan report ID");
      await http.post(`${this.#endpoint}/v2/scan/report`, {
        json: { reportId, kind: "FALSE_POSITIVE" }, retry: 0, redirect: "error", credentials: "omit",
      });
    }

    static async scan(request, options) {
      return http.post(`${this.#endpoint}/v2/scan`, {
        json: request,
        ...options
      }).json();
    }

    static async getTransferTx(query) {
      return http.get(`${this.#endpoint}/v3/transfer`, {
        searchParams: query,
        throwHttpErrors: false
      }).json();
    }

    static async postExecuteTransfer(request) {
      return http.post(`${this.#endpoint}/v3/transfer`, {
        json: request, retry: 0
      }).json();
    }

    static async getOverallPnl(address) {
      return http.get(`${this.#endpoint}/v1/pnl/${address}`, {
        retry: 0
      }).json();
    }

    static async getPnlPositions(address, query) {
      return http.get(`${this.#endpoint}/v1/pnl/${address}/positions`, {
        searchParams: query,
        retry: 0
      }).json();
    }

    static async getPnlPosition(address, positionId) {
      return http.get(`${this.#endpoint}/v1/pnl/${address}/positions/${positionId}`, {
        retry: 0
      }).json();
    }

    static async getPnlCalendar(address, month) {
      const reply = await http.get(`${this.#endpoint}/v1/pnl/${address}/calendar`, {
        searchParams: {
          month
        },
        retry: 0
      }).json();
      validatePnlCalendar(reply);
      return reply;
    }

    static async getPnlActivity(address, activityId) {
      return http.get(`${this.#endpoint}/v1/pnl/${address}/activity/${activityId}`).json();
    }

    static async postBroadcast(transaction, network) {
      try {
        return await http.post(`${this.#endpoint}/v1/broadcast`, {
          json: {
            tx: transaction,
            network
          }
        }).json();
      } catch (error) {
        if (error instanceof HttpError && error.response.status === 400) {
          const reply = await error.response.json().catch(() => null);
          if (typeof reply?.error === "string") throw new Error(reply.error);
        }
        throw error;
      }
    }

    static async getMultichainDepositAddresses(query) {
      const reply = await http.get(`${this.#endpoint}/v2/jupnet/deposit-addresses`, {
        searchParams: query,
        retry: 0,
        timeout: DEPOSIT_API_TIMEOUT
      }).json();
      if (!reply || !Array.isArray(reply.depositChains)) throw new Error("Invalid deposit addresses response");
      return reply;
    }

    static async getDepositChainIcons() {
      const reply = await http.get(`${this.#endpoint}/v2/jupnet/deposit-chain-icons`).json();
      if (!reply?.icons) throw new Error("Invalid deposit chain icons response");
      return reply;
    }

    static async getDepositTokens(query) {
      const reply = await http.get(`${this.#endpoint}/v2/jupnet/deposit-tokens`, {
        searchParams: query,
        retry: 0,
        timeout: DEPOSIT_API_TIMEOUT
      }).json();
      if (!reply || !Array.isArray(reply.tokens) || typeof reply.allChecksSucceeded !== "boolean") throw new Error("Invalid deposit tokens response");
      return reply;
    }

    static async getLendMarkets() {
      return http.get(`${this.#endpoint}/v1/lend/markets`).json();
    }

    static async getHomeBanners(address) {
      return http.get(`${this.#endpoint}/v1/banners`, {
        searchParams: address ? {
          wallet: address
        } : {}
      }).json();
    }
  };
}
