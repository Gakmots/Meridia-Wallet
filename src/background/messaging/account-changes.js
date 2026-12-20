import { extensionBrowser } from "../runtime/browser.js";
import { RuntimeMessenger } from "./runtime-messenger.js";

async function broadcastAccountChanged(change, recipients) {
  const tabs = await extensionBrowser.tabs.query({});
  for (const { id, url } of tabs) {
    if (id == null || !url) continue;
    const { hostname } = new URL(url);
    if (recipients.includes(hostname)) {
      RuntimeMessenger.sendMessage("accountChanged", change, { tabId: id, frameId: 0 }).catch(error => {
        console.error("Failed to deliver account change to tab", id, error);
      });
    }
  }
}

export { broadcastAccountChanged };
