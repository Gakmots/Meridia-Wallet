import { TriggerAuthTokenStore, TriggerVaultRegistrationStore } from "./account-and-request-state.js";
import { assertIsInitialised } from "./wallet-access.js";

export async function getTriggerAuthToken({ address }) {
  await assertIsInitialised();
  return { token: await TriggerAuthTokenStore.get(address) };
}

export async function setTriggerAuthToken({ address, token }) {
  await assertIsInitialised();
  await TriggerAuthTokenStore.set(address, token);
  return {};
}

export async function clearTriggerAuthToken({ address }) {
  await assertIsInitialised();
  await TriggerAuthTokenStore.clear(address);
  return {};
}

export async function isTriggerVaultRegistered({ address }) {
  await assertIsInitialised();
  return { registered: await TriggerVaultRegistrationStore.isRegistered(address) };
}

export async function markTriggerVaultRegistered({ address }) {
  await assertIsInitialised();
  await TriggerVaultRegistrationStore.markRegistered(address);
  return {};
}
