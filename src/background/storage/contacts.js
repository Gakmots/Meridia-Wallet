import { normalizeAddressForComparison } from "../wallet/contact-address.js";

const RECENT_LIMIT = 20;
const DELETED_LIMIT = 100;

function emptyRecentContacts() {
  return { contacts: [], cursors: {}, deleted: [] };
}

function insertRecent(contacts, address, lastInteraction) {
  const time = Date.parse(lastInteraction);
  const existing = contacts.findIndex(contact => contact.address === address);
  if (existing !== -1) {
    if (Date.parse(contacts[existing].lastInteraction) >= time) return;
    contacts.splice(existing, 1);
  }
  const index = contacts.findIndex(contact => Date.parse(contact.lastInteraction) <= time);
  contacts.splice(index === -1 ? contacts.length : index, 0, { address, lastInteraction });
  if (contacts.length > RECENT_LIMIT) contacts.pop();
}

export function createContactStores(storage, Mutex) {
  const recentMutex = new Mutex();
  const recent = storage.defineItem("local:recent_contacts", {
    init: emptyRecentContacts,
    version: 2,
    migrations: {
      2: previous => Array.isArray(previous) ? { ...emptyRecentContacts(), contacts: previous } : previous,
    },
  });
  const savedMutex = new Mutex();
  const saved = storage.defineItem("local:saved_contacts", { init: () => [] });

  const RecentContacts = {
    async list() {
      return recentMutex.runExclusive(async () => (await recent.getValue()).contacts);
    },

    async getCursor(address) {
      return recentMutex.runExclusive(async () => (await recent.getValue()).cursors[address]);
    },

    async upsert(address) {
      return recentMutex.runExclusive(async () => {
        const state = await recent.getValue();
        const newest = Date.parse(state.contacts[0]?.lastInteraction ?? "");
        const lastInteraction = new Date(Math.max(Date.now(), Number.isNaN(newest) ? 0 : newest + 1)).toISOString();
        insertRecent(state.contacts, address, lastInteraction);
        state.deleted = state.deleted.filter(deleted => deleted !== address);
        return recent.setValue(state);
      });
    },

    async recordRecipients(walletAddress, recipients, savedAddresses, cursor) {
      return recentMutex.runExclusive(async () => {
        const state = await recent.getValue();
        const known = [...savedAddresses, ...state.contacts.map(contact => contact.address), ...state.deleted];
        const chronological = recipients.toReversed().toSorted((first, second) => Date.parse(first.timestamp) - Date.parse(second.timestamp));

        for (const { address, timestamp } of chronological) {
          if (state.deleted.includes(address)) continue;
          const key = normalizeAddressForComparison(address);
          if (!savedAddresses.includes(address)
            && known.some(other => other !== address && normalizeAddressForComparison(other) === key)) continue;
          known.push(address);
          insertRecent(state.contacts, address, timestamp);
        }
        if (cursor) state.cursors[walletAddress] = cursor;
        return recent.setValue(state);
      });
    },

    async delete(address) {
      return recentMutex.runExclusive(async () => {
        const state = await recent.getValue();
        const contacts = state.contacts.filter(contact => contact.address !== address);
        const deleted = [...state.deleted, address].slice(-DELETED_LIMIT);
        return recent.setValue({ ...state, contacts, deleted });
      });
    },

    async reset() {
      return recentMutex.runExclusive(async () => recent.setValue(emptyRecentContacts()));
    },
  };

  const SavedContacts = {
    async list() {
      return savedMutex.runExclusive(async () => saved.getValue());
    },

    async upsert(contact) {
      return savedMutex.runExclusive(async () => {
        const contacts = await saved.getValue();
        const existing = contacts.find(item => item.address === contact.address);
        if (existing) existing.label = contact.label;
        else contacts.unshift(contact);
        return saved.setValue(contacts);
      });
    },

    async delete(address) {
      return savedMutex.runExclusive(async () => saved.setValue(
        (await saved.getValue()).filter(contact => contact.address !== address),
      ));
    },

    async reorder(addresses) {
      return savedMutex.runExclusive(async () => {
        const contacts = await saved.getValue();
        const ordered = [];
        for (const address of addresses) {
          const contact = contacts.find(item => item.address === address);
          if (!contact) throw new Error(`Failed to find contact with address ${address}`);
          ordered.push(contact);
        }
        return saved.setValue(ordered);
      });
    },

    async reset() {
      return savedMutex.runExclusive(async () => saved.setValue([]));
    },
  };

  return { RecentContacts, SavedContacts };
}
