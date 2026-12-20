import { Mutex } from "../../background/vendor/concurrency.js";
import { Encoding } from "../../shared/solana-encoding.js";
import { onCleanup } from "../runtime/solid-reactivity.js";
import { syncCrypto } from "../vendor/sync-crypto.js";
import { parseSyncAccounts } from "./sync-accounts.js";
import { createSyncPairingSecret, decryptSyncPayload, encryptSyncPayload, verifySyncPeer } from "./sync-payload.js";

const relayBaseUrl = "wss://wallet-api.jup.ag/v1/relay/";
const closeDelayMs = 5000;

function isNonemptyString(value) {
  return typeof value === "string" && value.length > 0;
}

function parseRelayMessage(raw) {
  let message;
  try {
    message = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof message !== "object" || message === null) return null;

  const { type, value, mac } = message;
  switch (type) {
    case "public_key":
      if (!isNonemptyString(value)) return null;
      if (!("mac" in message) || mac === null) return { type, value };
      return isNonemptyString(mac) ? { type, value, mac } : null;
    case "encrypted_message":
      return isNonemptyString(value) ? { type, value } : null;
    case "public_key_ack":
    case "encrypted_message_ack":
      return { type };
    default:
      return null;
  }
}

function decodePeerPublicKey(value) {
  try {
    const key = Encoding.unmarshalBase64(value);
    if (key.length === syncCrypto.box.publicKeyLength && Encoding.marshalBase64(key) === value) return key;
  } catch {
    return null;
  }
  return null;
}

export function createRelaySession({ send, callbacks, createSessionId }) {
  const keyPair = syncCrypto.box.keyPair();
  const sessionId = createSessionId();
  const pairingSecret = createSyncPairingSecret();
  const publicKey = Encoding.marshalBase64(keyPair.publicKey);
  const qrPayload = JSON.stringify({ publicKey, sessionId, pairingSecret });
  const messageQueue = new Mutex();
  let peer;
  let sentExport = false;
  let reportedUnverifiedPairing = false;
  let receivedCiphertext;
  let cancelled = false;
  let exportCompleted = false;
  let reportedInvalidPayload = false;

  async function acceptPeerKey({ value, mac }) {
    if (peer) {
      if (peer.publicKey === value) send({ type: "public_key_ack" });
      return;
    }
    const peerPublicKey = decodePeerPublicKey(value);
    if (!peerPublicKey) {
      console.warn("[JupiterSync] discarded malformed peer public key");
      return;
    }
    const verification = await verifySyncPeer({ pairingSecret, sessionId, extensionPublicKey: publicKey, peerPublicKey: value, mac });
    if (cancelled) return;
    if (verification !== "authenticated") {
      if (!reportedUnverifiedPairing) {
        reportedUnverifiedPairing = true;
        callbacks.onUnverifiedPairing();
      }
      console.warn(verification === "untagged"
        ? "[JupiterSync] rejected peer key without pairing authentication"
        : "[JupiterSync] discarded unauthenticated peer key");
      return;
    }

    const point = syncCrypto.scalarMult(keyPair.secretKey, peerPublicKey);
    if (syncCrypto.verify(point, new Uint8Array(syncCrypto.scalarMult.groupElementLength))) {
      console.warn("[JupiterSync] discarded low-order peer public key");
      return;
    }
    const sharedSecret = syncCrypto.box.before(peerPublicKey, keyPair.secretKey);
    peer = { publicKey: value, sharedSecret };
    send({ type: "public_key_ack" });

    if (callbacks.type === "export") {
      callbacks.onReady(payload => {
        if (cancelled || exportCompleted || sentExport) return;
        send({ type: "encrypted_message", value: encryptSyncPayload(JSON.stringify(payload), sharedSecret) });
        sentExport = true;
      });
    }
  }

  async function receiveAccounts(ciphertext) {
    if (callbacks.type !== "import") return;
    if (!peer) {
      console.warn("[JupiterSync] encrypted_message received before key exchange");
      return;
    }
    if (receivedCiphertext !== undefined) {
      if (ciphertext === receivedCiphertext) send({ type: "encrypted_message_ack" });
      return;
    }
    const plaintext = decryptSyncPayload(ciphertext, peer.sharedSecret);
    if (plaintext === null) {
      console.warn("[JupiterSync] discarded unreadable sync payload");
      return;
    }
    const accounts = parseSyncAccounts(plaintext);
    if (!accounts) {
      if (!reportedInvalidPayload) {
        reportedInvalidPayload = true;
        callbacks.onInvalidPayload?.();
      }
      return;
    }
    await callbacks.onDecryptedMessage(accounts);
    if (cancelled) return;

    receivedCiphertext = ciphertext;
    let acknowledged = false;
    try {
      send({ type: "encrypted_message_ack" });
      acknowledged = true;
    } catch {
      console.warn("[JupiterSync] could not acknowledge stored wallets");
    }
    callbacks.onDone?.({ acknowledged });
  }

  async function handleMessage(raw) {
    const message = parseRelayMessage(raw);
    if (!message) {
      console.warn("[JupiterSync] discarded unrecognised or malformed relay message");
      return;
    }
    switch (message.type) {
      case "public_key":
        await acceptPeerKey(message);
        return;
      case "encrypted_message":
        await receiveAccounts(message.value);
        return;
      case "encrypted_message_ack":
        if (callbacks.type === "export" && sentExport && !exportCompleted) {
          exportCompleted = true;
          callbacks.onDone();
        }
    }
  }

  return {
    sessionId,
    qrPayload,
    handleMessage: raw => messageQueue.runExclusive(() => cancelled ? undefined : handleMessage(raw)),
    cancel() { cancelled = true; },
  };
}

export function useSyncRelay(createSessionId) {
  let disconnect;

  function connect(callbacks) {
    disconnect?.();
    let active = true;
    const session = createRelaySession({ send, callbacks, createSessionId });
    const socket = new WebSocket(`${relayBaseUrl}${session.sessionId}/ws`);

    function send(message) {
      if (!active || socket.readyState !== WebSocket.OPEN) throw new Error("Jupiter Sync connection closed");
      socket.send(JSON.stringify(message));
    }

    socket.onopen = () => { if (active) callbacks.onOpen(session.qrPayload); };
    socket.onerror = () => { console.warn("[JupiterSync] WebSocket error"); };
    socket.onclose = () => { if (active) callbacks.onDisconnected?.(); };
    socket.onmessage = event => {
      session.handleMessage(String(event.data)).catch(() => {
        if (active) console.warn("[JupiterSync] failed to handle message");
      });
    };
    disconnect = () => {
      active = false;
      session.cancel();
      setTimeout(() => socket.close(), closeDelayMs);
    };
  }

  onCleanup(() => disconnect?.());
  return { connect };
}
