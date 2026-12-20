export function hardwareSolanaPath({ type, index, path }, prefix = "") {
  switch (type) {
    case "root":
      return `${prefix}44'/501'`;
    case "current":
      return `${prefix}44'/501'/${index}'/0'`;
    case "legacy":
      return `${prefix}44'/501'/${index}'`;
    case "bip32":
    case "ledger-live":
      return `${prefix}44'/501'/${index}'/0'/0'`;
    case "backpack-legacy":
      return `${prefix}44'/501'/0'/0'/${index}'`;
    case "custom":
      return path;
  }
}
