import { t } from "../i18n/index.js";
import { html, nothing } from "../vendor/lit-html.js";
import { ApprovalButtons } from "../approvals/approval-controls.js";
import { renderSettingsPage } from "./settings-layout.js";

const passwordFields = [
  { name: "current-input", label: t("Current Password"), placeholder: t("Enter your current password") },
  { name: "new-input", label: t("New Password"), placeholder: t("Enter your new password") },
  { name: "confirm-input", label: t("Confirm New Password"), placeholder: t("Confirm your new password") },
];

export function createChangePasswordSettings({ PageHeader, WalletClient, useBack, useModal, useSettings }) {
  return function ChangePasswordScreen() {
    const { alert } = useModal();
    const { refresh, isBiometricEnabled } = useSettings();
    const back = useBack();
    const buttons = ApprovalButtons({ onApproveClick: () => {}, onCancelClick: back, approveTitle: t("Update") });

    async function updatePassword(event) {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const [oldPassword, newPassword, confirmedPassword] = passwordFields.map(({ name }) =>
        data.get(name)?.toString().trim() ?? "",
      );
      if ([oldPassword, newPassword, confirmedPassword].some(password => password.length < 6)) return;
      if (newPassword !== confirmedPassword) {
        alert({ title: t("Failed to Update Password"), content: t("New passwords do not match.") });
        return;
      }
      const biometricWasEnabled = isBiometricEnabled();
      try {
        await WalletClient.updatePassword({ oldPassword, newPassword });
        await refresh();
        alert({
          title: t("Password Updated"),
          content: biometricWasEnabled
            ? t("Your password has been updated successfully. Biometric unlock has been disabled and will need to be re-enabled.")
            : t("Your password has been updated successfully."),
        });
        back();
      } catch (error) {
        console.error("Failed to update password", error);
        alert({ title: t("Failed to Update Password"), content: t("Current password entered is incorrect.") });
      }
    }

    return renderSettingsPage(PageHeader, t("Change Password"), header => html`${header}
      ${isBiometricEnabled() ? html`
        <div class="flex items-start gap-2 rounded-xl bg-yellow-500/10 p-3 text-sm leading-tight text-yellow-200">
          <div class="i-tabler:alert-triangle mt-0.5 size-5 shrink-0"></div>
          <span>${t("Changing your password will disable biometric unlock. You'll need to re-enable it after updating your password.")}</span>
        </div>` : nothing}
      <form class="space-y-3" @submit=${updatePassword}>
        ${passwordFields.map(({ name, label, placeholder }) => html`
          <div class="flex flex-col">
            <label class="text-zinc-400" for=${name}>${label}</label>
            <input class="transition-100 focus:ring-primary-200 w-full rounded-xl bg-zinc-900 p-3 ring-1 ring-zinc-800 outline-none"
              placeholder=${placeholder} name=${name} id=${name} minlength="6" type="password">
          </div>`)}
        ${buttons}
      </form>`);
  };
}
