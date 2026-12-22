export const DEFAULT_AUTO_APPROVE_SETTINGS = Object.freeze({
  jupiterAutoApprove: false,
  meteoraAutoApprove: false,
  orbAutoApprove: false,
  autoApproveNotifications: true,
  perTxUsd: 100,
  dailyUsd: 100,
  sessionMinutes: 30,
});

export const AUTO_APPROVE_SESSION_MINUTES = Object.freeze([30, 60, 120, 240, 480, 720]);

export function isAutoApproveLimit(value) {
  return value === null || Number.isFinite(value) && value > 0 && Number.isSafeInteger(Math.round(value * 100));
}
