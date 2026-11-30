export function createPassphraseField({ label, name = "bip39-passphrase", description, required = false }) {
  const field = document.createElement("label");
  field.className = "meridia-passphrase-field";
  const title = document.createElement("span");
  title.textContent = label;
  const input = document.createElement("input");
  input.type = "password";
  input.name = name;
  input.autocomplete = "off";
  input.autocapitalize = "off";
  input.spellcheck = false;
  input.required = required;
  input.setAttribute("data-lpignore", "true");
  input.setAttribute("data-1p-ignore", "");
  field.append(title, input);
  if (description) {
    const note = document.createElement("small");
    note.textContent = description;
    field.append(note);
  }
  return { field, input };
}
