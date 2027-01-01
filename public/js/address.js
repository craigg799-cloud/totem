// Phones keep saved data per web address. If the app's address changes, people have to carry their log across in a backup file.
// This spots someone still on the old address, so the app can show them how. It reads the one address in settings.js.
import { SETTINGS } from "./settings.js";
export function newAddress(here = globalThis.location?.origin, address = SETTINGS.address) {
  if (!address || !here || /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(here)) return null;
  const home = new URL(address);
  if (here === home.origin) return null;
  const host = new URL(here).hostname;
  return [".", "--"].some((x) => host.endsWith(x + home.hostname)) ? null : home.href;     // a host's test copies, like abc123.site.pages.dev or deploy-preview-7--site.netlify.app
}
