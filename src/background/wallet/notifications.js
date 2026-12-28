import { extensionBrowser } from "../runtime/browser.js";

export function sendNotification(notification) {
  return extensionBrowser.notifications.create({
    type: "basic",
    iconUrl: "/icon/128.png",
    title: notification.title,
    message: notification.description
  });
}
