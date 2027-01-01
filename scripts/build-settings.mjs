// The public build settings of the websites (docs/deploy-cloudflare.md): what the browser gets to see anyway, such as the
// Firebase web settings. They are kept as plain settings of the Worker `fauward-build-settings`, which serves nothing, so
// that no value is in this public repository. Prints NAME=value lines for $GITHUB_ENV.
const key = process.env.CLOUDFLARE_API_TOKEN;
const api = async (path) => {
  const reply = await fetch(`https://api.cloudflare.com/client/v4${path}`, { headers: { authorization: `Bearer ${key}` } });
  if (!reply.ok) throw new Error(`${path.replace(/[0-9a-f]{32}/, "<account>")}: ${reply.status}`);
  return (await reply.json()).result;
};
const accounts = await api("/accounts");
if (accounts.length !== 1) throw new Error(`the key reaches ${accounts.length} accounts, expected one`);
const { bindings } = await api(`/accounts/${accounts[0].id}/workers/scripts/fauward-build-settings/settings`);
const settings = bindings.filter((b) => b.type === "plain_text" && /^(NEXT_PUBLIC|VITE)_[A-Z0-9_]+$/.test(b.name));
if (!settings.length) throw new Error("fauward-build-settings holds no settings");
for (const { name, text } of settings) {
  if (/[\r\n]/.test(text)) throw new Error(`${name} has more than one line`);
  console.error(`::add-mask::${text}`); // public, but the log needn't repeat it
  console.log(`${name}=${text}`);
}
console.error(`${settings.length} settings: ${settings.map((s) => s.name).join(", ")}`);
