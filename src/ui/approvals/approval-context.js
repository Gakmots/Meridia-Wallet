import { t } from "../i18n/index.js";
import { BlockedAddressNotice } from "../accounts/blocked-address-notice.js";
import { insert } from "../runtime/dom-slots.js";
import { Show, createComponent, createMemo } from "../runtime/solid-reactivity.js";
import { useQuery } from "../vendor/query.js";
import { useSearchParams } from "../vendor/router.js";

export function useApprovalRequestId() {
  const [params] = useSearchParams();
  return createMemo(() => typeof params.id === "string" ? params.id || null : null);
}

export function createApprovalContext({ WalletApi, WalletClient, useScreening }) {
  function BlockedAddressScreen(props) {
    const requestId = useApprovalRequestId();
    const panel = document.createElement("div");
    panel.className = "flex flex-1 flex-col p-4";
    insert(panel, createComponent(BlockedAddressNotice, {
      get address() { return props.address; },
      action: {
        label: t("Close"),
        async onClick() { await WalletClient.approve({ id: requestId(), isApproved: false }); },
      },
    }));
    return panel;
  }

  function ApprovalAccountBoundary(props) {
    const { query } = useScreening(() => props.address);
    return createComponent(Show, {
      get when() { return query.data === true && props.address; },
      get fallback() { return props.children; },
      children: address => createComponent(BlockedAddressScreen, { get address() { return address(); } }),
    });
  }

  function useSiteScan(readRequest) {
    return {
      report: id => WalletApi.reportFalsePositive(id),
      scan: useQuery(() => ({
        queryKey: ["scan", readRequest()],
        queryFn: () => WalletApi.scan(readRequest()),
        enabled: readRequest().site !== "" && (readRequest().tx ? (readRequest().tx?.length ?? 0) >= 1 : true),
        staleTime: Infinity,
      })),
    };
  }

  return { BlockedAddressScreen, ApprovalAccountBoundary, useSiteScan };
}
