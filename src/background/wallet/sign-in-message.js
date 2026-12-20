const SIGN_IN_FIELDS = [
  ["URI", "uri"],
  ["Version", "version"],
  ["Chain ID", "chainId"],
  ["Nonce", "nonce"],
  ["Issued At", "issuedAt"],
  ["Expiration Time", "expirationTime"],
  ["Not Before", "notBefore"],
  ["Request ID", "requestId"],
];

const SIGN_IN_HEADER = "(?<domain>[^\\n]+?) wants you to sign in with your Solana account:\\n";
const ACCOUNT_LINE = "(?<address>[^\\n]+)(?:\\n|$)";
const STATEMENT = "(?:\\n(?<statement>[\\S\\s]*?)(?:\\n|$))??";
const OPTIONAL_FIELDS = SIGN_IN_FIELDS.map(([label, name]) => `(?:\\n${label}: (?<${name}>[^\\n]+))?`).join("");
const RESOURCES = "(?:\\nResources:(?<resources>(?:\\n- [^\\n]+)*))?";
const SIGN_IN_PATTERN = new RegExp(`^${SIGN_IN_HEADER}${ACCOUNT_LINE}${STATEMENT}${OPTIONAL_FIELDS}${RESOURCES}\\n*$`);

export function parseSignInMessage(message) {
  const fields = SIGN_IN_PATTERN.exec(message)?.groups;
  if (!fields) return null;
  return { ...fields, resources: fields.resources?.split("\n- ").slice(1) };
}

export function encodeSignInMessage({ domain, address, statement, resources, ...fields }) {
  const sections = [`${domain} wants you to sign in with your Solana account:\n${address}`];
  if (statement) sections.push(statement);

  const details = SIGN_IN_FIELDS.flatMap(([label, name]) => fields[name] ? [`${label}: ${fields[name]}`] : []);
  if (resources) {
    details.push("Resources:");
    for (const resource of resources) details.push(`- ${resource}`);
  }
  if (details.length) sections.push(details.join("\n"));

  return new TextEncoder().encode(sections.join("\n\n"));
}
