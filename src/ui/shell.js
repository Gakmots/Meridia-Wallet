import { t } from "./i18n/index.js";
function brandMarkPath(locked) {
  return locked ? "/icon/meridia-locked.svg" : "/icon/meridia.svg";
}

export function updateWalletHeaderMark(locked) {
  const mark = document.querySelector("[data-wallet-brand-mark]");
  if (mark) mark.src = brandMarkPath(locked);
}

export function createBrandMark(props = {}) {
  const mark = document.createElement("img");
  mark.src = brandMarkPath(props.locked);
  mark.className = ["meridian-mark", props.class].filter(Boolean).join(" ");
  mark.alt = "";
  return mark;
}

function createAction(label, description, action, featured = false) {
  const button = document.createElement("wa-button");
  button.type = "button";
  button.className = "welcome-action";
  button.variant = featured ? "brand" : "neutral";
  if (!featured) button.appearance = "filled";
  button.addEventListener("click", action);

  const title = document.createElement("span");
  title.className = "welcome-action-title";
  title.textContent = label;

  const detail = document.createElement("span");
  detail.className = "welcome-action-detail";
  detail.textContent = description;

  const arrow = document.createElement("span");
  arrow.className = "welcome-action-arrow";
  arrow.textContent = "→";
  arrow.setAttribute("aria-hidden", "true");

  button.append(title, detail, arrow);
  return button;
}

export function renderWalletWelcome({ create, restore, sync }) {
  const section = document.createElement("section");
  section.className = "meridian-welcome";
  section.setAttribute("aria-labelledby", "meridian-welcome-title");

  const heading = document.createElement("h1");
  heading.id = "meridian-welcome-title";
  heading.textContent = t("Set up your Solana wallet");

  const actions = document.createElement("div");
  actions.className = "welcome-actions";
  actions.append(
    createAction(t("Create a new wallet"), t("Generate a recovery phrase"), create, true),
    createAction(t("Import an existing wallet"), t("Use a phrase, key, device, or watch address"), restore)
  );

  const footer = document.createElement("footer");
  const syncButton = document.createElement("wa-button");
  syncButton.type = "button";
  syncButton.appearance = "plain";
  syncButton.size = "s";
  syncButton.textContent = t("Transfer from Jupiter Mobile");
  syncButton.addEventListener("click", sync);
  footer.append(syncButton);

  section.append(heading, actions, footer);
  return section;
}
