export function createContactQuery({ WalletClient, useQuery }) {
  return function useContacts() {
    return useQuery(() => ({
      queryKey: ["contacts"],
      staleTime: 1_000,
      async queryFn() {
        const [saved, recent] = await Promise.all([
          WalletClient.listSavedContacts(), WalletClient.listRecentContacts(),
        ]);
        return { saved: saved.contacts, recent: recent.contacts };
      },
    }));
  };
}
