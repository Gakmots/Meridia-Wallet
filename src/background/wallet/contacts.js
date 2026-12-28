import { isAddress } from "../../shared/solana-kit.js";
import { maxAddressLabelGraphemes, validateLabel } from "../../shared/wallet-labels.js";
import { isRecipientsCursor, resemblesAnotherContact } from "./contact-address.js";
import { EncryptedAccountStore } from "./account-and-request-state.js";
import { RecentContacts, SavedContacts } from "./settings-and-request-policy.js";
import { assertIsInitialised } from "./wallet-access.js";

export async function listSavedContacts() {
  await assertIsInitialised();
  return { contacts: await SavedContacts.list() };
}

export async function upsertSavedContact({ address, label }) {
  await assertIsInitialised();
  if (!isAddress(address)) throw new Error("Invalid contact address");
  const trimmed = label.trim();
  if (!trimmed) throw new Error("Label cannot be empty");
  if (validateLabel(trimmed, maxAddressLabelGraphemes)) throw new Error("Invalid contact label");
  await SavedContacts.upsert({ address, label: trimmed });
  return {};
}

export async function deleteSavedContact({ address }) {
  await assertIsInitialised();
  if (!isAddress(address)) throw new Error("Invalid contact address");
  await SavedContacts.delete(address);
  return {};
}

export async function reorderSavedContacts({ addresses }) {
  await assertIsInitialised();
  await SavedContacts.reorder(addresses);
  return {};
}

export async function listRecentContacts() {
  await assertIsInitialised();
  const [recent, saved, wallets] = await Promise.all([RecentContacts.list(), SavedContacts.list(), EncryptedAccountStore.list()]);
  const labels = contacts => new Map(contacts.filter(contact => contact.label).map(contact => [contact.address, contact.label]));
  const savedLabels = labels(saved);
  const walletLabels = labels(wallets);
  return {
    contacts: recent
      .filter(contact => !resemblesAnotherContact(contact.address, { recent, saved, wallets }))
      .map(contact => {
        const label = savedLabels.get(contact.address) ?? walletLabels.get(contact.address);
        return label ? { ...contact, label } : contact;
      }),
  };
}

export async function upsertRecentContact({ address }) {
  await assertIsInitialised();
  if (!isAddress(address)) throw new Error("Invalid contact address");
  await RecentContacts.upsert(address);
  return {};
}

export async function deleteRecentContact({ address }) {
  await assertIsInitialised();
  if (!isAddress(address)) throw new Error("Invalid contact address");
  await RecentContacts.delete(address);
  return {};
}

export async function getRecentRecipientsCursor({ wallet }) {
  await assertIsInitialised();
  if (!isAddress(wallet)) throw new Error("Invalid wallet address");
  return { cursor: await RecentContacts.getCursor(wallet) };
}

export async function recordRecentRecipients(request) {
  await assertIsInitialised();
  const { wallet, recipients, cursor } = request;
  if (!isAddress(wallet)) throw new Error("Invalid wallet address");
  if (!recipients.every(({ address }) => isAddress(address))) throw new Error("Invalid contact address");
  if (recipients.some(({ timestamp }) => Number.isNaN(Date.parse(timestamp)))) throw new Error("Invalid contact timestamp");
  if (cursor !== undefined && !isRecipientsCursor(cursor)) throw new Error("Invalid recipients cursor");
  const [saved, wallets] = await Promise.all([SavedContacts.list(), EncryptedAccountStore.list()]);
  const account = wallets.find(({ address }) => address === wallet);
  if (!account || account.type === "readonly") throw new Error("Invalid wallet address");
  await RecentContacts.recordRecipients(wallet, recipients, [...saved, ...wallets].map(({ address }) => address), cursor);
  return {};
}
