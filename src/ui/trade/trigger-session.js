import { t } from "../i18n/index.js";
import { createSignal } from "../runtime/solid-reactivity.js";
import { Mutex } from "../../background/vendor/concurrency.js";
import { HTTPError } from "../../shared/http.js";
import { Encoding } from "../runtime/codecs.js";

function unauthorized(error) {
  return error instanceof HTTPError && [401, 403].includes(error.response.status);
}

export function createWalletTransactionSigner(client) {
  return async function signWalletTransaction(account, transaction) {
    const { signedTransactions } = await client.signTransactions({
      origin: window.location.origin, signerAddress: account.address,
      transactions: [transaction], skipApproval: true, forcePopup: true,
    });
    return signedTransactions[0];
  };
}

export function createTriggerSession({ useWallet, useToast, api, client, supportsLedgerMessages, ledgerUnlockAction, requiresTransaction }) {
  const mutex = new Mutex();

  async function authenticate(account, type) {
    const { address } = account;
    const challenge = await api.authChallenge({ type, walletPubkey: address });
    const signing = { origin: window.location.origin, signerAddress: address, forcePopup: true };

    if (challenge.type !== "message") {
      const { signedTransactions } = await client.signTransactions({ ...signing, transactions: [challenge.transaction] });
      return (await api.authVerify({ type: "transaction", walletPubkey: address, signedTransaction: signedTransactions[0] })).token;
    }

    const message = Encoding.marshalBase64(new TextEncoder().encode(challenge.challenge));
    const asBase58 = signature => Encoding.marshalBase58(Encoding.unmarshalBase64(signature));
    if (account.type === "ledger" || account.type === "trezor") {
      const { signature, signedOffchainMessage } = await client.signOffchainMessage({
        ...signing, messageVersion: 1, message,
        requiredSigners: [Encoding.marshalBase64(Encoding.unmarshalBase58(address))],
      });
      return (await api.authVerify({ type: "ocms", walletPubkey: address, signature: asBase58(signature), signedOffchainMessage })).token;
    }

    const { signatures } = await client.signMessages({ ...signing, messages: [message], skipApproval: true });
    return (await api.authVerify({ type: "message", walletPubkey: address, signature: asBase58(signatures[0]) })).token;
  }

  return function useTriggerSession() {
    const { selectedAccount } = useWallet();
    const toast = useToast();

    function requireAccount() {
      const account = selectedAccount();
      if (!account) throw new Error("No account selected");
      if (account.type === "readonly") throw new Error("Read-only wallets cannot place trigger orders");
      return account;
    }

    async function ledgerCanSignMessages() {
      let dismiss = () => {};
      try {
        return await supportsLedgerMessages(action => {
          dismiss();
          dismiss = toast.show({
            message: action === ledgerUnlockAction() ? t("Unlock your Ledger device") : t("Open the Solana app on your Ledger device"),
            duration: 300_000,
          });
        });
      } finally {
        dismiss();
      }
    }

    function authFor(account) {
      return mutex.runExclusive(async () => {
        const { address } = account;
        const { token: saved } = await client.getTriggerAuthToken({ address });
        if (saved) return saved;
        const needsTransaction = account.type === "keystone" || (account.type === "ledger" && !await ledgerCanSignMessages());
        let token;
        try {
          token = await authenticate(account, needsTransaction ? "transaction" : "message");
        } catch (error) {
          if (!requiresTransaction(error)) throw error;
          token = await authenticate(account, "transaction");
        }
        await client.setTriggerAuthToken({ address, token });
        return token;
      });
    }

    async function getAuthToken() {
      return authFor(requireAccount());
    }

    async function callWithAuthRetry(request) {
      const account = requireAccount();
      const token = await authFor(account);
      try {
        return await request(token);
      } catch (error) {
        if (!unauthorized(error)) throw error;
        await client.clearTriggerAuthToken({ address: account.address });
        return request(await authFor(account));
      }
    }

    async function ensureVaultRegistered() {
      const { address } = requireAccount();
      const token = await getAuthToken();
      const { registered } = await client.isTriggerVaultRegistered({ address });
      if (registered) return;
      try {
        await api.checkVault(token);
      } catch (error) {
        if (unauthorized(error)) {
          await client.clearTriggerAuthToken({ address });
          throw new Error("Your session expired. Please try again.");
        }
        if (!(error instanceof HTTPError && error.response.status === 404)) throw error;
        await api.registerVault(token);
      }
      await client.markTriggerVaultRegistered({ address });
    }

    return { getAuthToken, callWithAuthRetry, ensureVaultRegistered };
  };
}

export function createTriggerAuthStatus({ client, useWallet, useQuery, useTriggerSession, pairDevice, isPairingRequired }) {
  return function useTriggerAuthStatus() {
    const { selectedAccount } = useWallet();
    const { getAuthToken } = useTriggerSession();
    const [isAuthenticating, setAuthenticating] = createSignal(false);
    const [requiresPairing, setRequiresPairing] = createSignal(false);
    const address = () => selectedAccount()?.address ?? null;
    const query = useQuery(() => ({
      queryKey: ["trigger-auth-status", address()],
      enabled: !!address(),
      async queryFn() {
        const wallet = address();
        return wallet ? !!(await client.getTriggerAuthToken({ address: wallet })).token : false;
      },
    }));

    async function authenticate() {
      setAuthenticating(true);
      setRequiresPairing(false);
      try {
        await getAuthToken();
        await query.refetch();
      } catch (error) {
        setRequiresPairing(isPairingRequired(error));
        throw error;
      } finally {
        setAuthenticating(false);
      }
    }

    async function pairAndAuthenticate() {
      setAuthenticating(true);
      try {
        await pairDevice();
        await authenticate();
      } finally {
        setAuthenticating(false);
      }
    }

    return {
      query, hasAuth: () => query.data ?? false, authenticate, isAuthenticating, requiresPairing, pairAndAuthenticate,
      async refetch() { await query.refetch(); },
    };
  };
}
