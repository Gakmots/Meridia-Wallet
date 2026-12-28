import { Mutex } from "../vendor/concurrency.js";
import { PassphraseSession } from "../passphrase-session.js";

// One set of locks and one passphrase lifetime per background worker.
// All signing paths, including Auto Earn, must share the policy lock.
export const walletMutationMutex = new Mutex();
export const signingPolicyMutex = new Mutex();
export const passphrases = new PassphraseSession();
