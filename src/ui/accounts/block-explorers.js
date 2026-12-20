import { walletEvents } from "../../shared/wallet-metrics.js";
import { createComponent, createContext, createMemo, mergeProps, useContext } from "../runtime/solid-reactivity.js";
import { mergeClasses } from "../vendor/classes.js";
import { OrbIcon, SolanaIcon, SolscanIcon } from "./explorer-icons.js";

function explorerLinks(origin, addressPath) {
  return ({ type, value }) => {
    if (type === "address") return `${origin}/${addressPath}/${value}`;
    if (type === "tx") return `${origin}/tx/${value}`;
  };
}

export const explorers = {
  orb: {
    id: "orb", name: "Orb", Icon: OrbIcon,
    links: explorerLinks("https://orb.helius.dev", "address"),
  },
  solscan: {
    id: "solscan", name: "Solscan", Icon: SolscanIcon,
    links: explorerLinks("https://solscan.io", "account"),
  },
  explorer: {
    id: "explorer", name: "Explorer",
    Icon: props => createComponent(SolanaIcon, mergeProps(props, {
      get class() { return mergeClasses("fill-#14f195", props.class); },
    })),
    links: explorerLinks("https://explorer.solana.com", "address"),
  },
};

export function createBlockExplorerProvider({ useSettings, useMetrics }) {
  const context = createContext();

  function BlockExplorerProvider(props) {
    const { settings, updateUserSettings } = useSettings();
    const { sendEvent } = useMetrics();
    const selectedExplorer = createMemo(() => explorers[settings.explorer] || explorers.solscan);

    function updateExplorer(explorer) {
      return updateUserSettings({ type: "setExplorer", explorer });
    }

    function openExplorer(target) {
      const url = selectedExplorer().links(target);
      sendEvent(walletEvents.BLOCK_EXPLORER_OPENED, { explorer: selectedExplorer().id, type: target.type });
      window.open(url, "_blank");
    }

    return createComponent(context.Provider, {
      value: { selectedExplorer, updateExplorer, openExplorer },
      get children() { return props.children; },
    });
  }

  function useBlockExplorer() {
    const explorer = useContext(context);
    if (!explorer) throw new Error("useExplorer must be used within a ExplorerProvider");
    return explorer;
  }

  return [BlockExplorerProvider, useBlockExplorer];
}
