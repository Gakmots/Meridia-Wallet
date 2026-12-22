import { browserApi } from "../../shared/browser-api.js";

export async function openDeviceReconnect(device) {
  const url = browserApi.runtime.getURL("pair-device.html?" + new URLSearchParams({ device }));
  const window = await browserApi.windows.getLastFocused({ windowTypes: ["normal"] }).catch(() => null);
  return window?.id ? browserApi.tabs.create({ windowId: window.id, url }) : browserApi.windows.create({ url });
}
