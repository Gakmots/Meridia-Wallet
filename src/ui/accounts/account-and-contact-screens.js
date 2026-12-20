import { createAddressBook } from "../address-book/address-book.js";
import { createContactEditor } from "../address-book/contact-editor.js";
import { Encoding } from "../runtime/codecs.js";
import { spread } from "../runtime/dom-properties.js";
import { mergeProps } from "../runtime/solid-reactivity.js";
import { useLocation, useNavigate, useParams, useSearchParams } from "../vendor/router.js";
import { createAccountKeyScreen, createManageWalletsScreen } from "./account-screens.js";
import { createKeyExportDialog } from "./key-export-dialog.js";
import { createRenameAccountScreen } from "./rename-account.js";

export function createAccountAndContactScreens({
  PageHeader, AccountList, ScrollArea, Dialog, ShortAddress, Avatar, AddressTags, Menu, SortableList,
  ResolvedAddress, WalletClient, getTransform, isValidRecipient, recipientError,
  useWallet, useBack, useModal, useSettings, useClipboardFeedback, useContacts, useDragItem, useSortState,
  useBlockExplorer, useAddressCurve, useDomainResolution, useTokenPortfolio,
}) {
  const WalletAccountsScreen = createManageWalletsScreen({
    PageHeader, AccountList, ScrollArea, useLocation, useWallet,
  });
  const AccountKeyScreen = createAccountKeyScreen({
    PageHeader, ConfirmExport: createKeyExportDialog({ Dialog, WalletClient, useModal }),
    toBase58: value => Encoding.marshalBase58(Encoding.unmarshalBase64(value)),
    useBack, useParams, useWallet,
  });
  const AddressBookScreen = createAddressBook({
    PageHeader, Avatar, AddressTags, Menu, ShortAddress, SortableList, WalletClient,
    getTransform, useClipboardFeedback, useContacts, useDragItem, useSortState,
    useBlockExplorer, useModal, useNavigate, useSearchParams, useWallet,
    bindDragHandle: (button, read) => spread(button, mergeProps({}, read), false, true),
  });
  const SaveAddressBookEntryScreen = createContactEditor({
    PageHeader, ResolvedAddress, WalletClient, isValidRecipient, recipientError,
    useAddressCurve, useBack, useDomainResolution, useSearchParams, useTokenPortfolio,
  });
  const RenameAccountScreen = createRenameAccountScreen({
    PageHeader, ShortAddress, useBack, useParams, useSettings, useWallet,
  });

  return { WalletAccountsScreen, AccountKeyScreen, RenameAccountScreen, AddressBookScreen, SaveAddressBookEntryScreen };
}
