// Feedback without an account. The app never sends anything itself: it writes the message out, shows every word of it, and the person shares or copies it.
import { $, closeSheet, esc, on, sheet, toast } from "../ui.js";
import { CACHE_PREFIX, read, readJSON, writeJSON } from "../keys.js";
import { SETTINGS } from "../settings.js";

// The last thing that went wrong, kept on the phone so a tester can pass it on. A message and a place in the code, nothing about them.
const keep = (message, where) => writeJSON("error", { on: new Date().toISOString().slice(0, 16), text: `${String(message).slice(0, 140)} ${where || ""}`.trim() });
addEventListener("error", (e) => { if (e.message) keep(e.message, `${(e.filename || "").split("/").pop()}:${e.lineno}`); }); addEventListener("unhandledrejection", (e) => keep(e.reason?.message || e.reason, "promise"));

const SCREENS = { today: "Today", train: "Train", eat: "Eat", list: "Shop list", progress: "Progress", store: "Shop" };
// "Android 15, Chrome 141": enough to find a bug, and not enough to find a person.
export function phoneName(ua) {
  const os = /iPhone|iPad/.test(ua) ? `iPhone${(ua.match(/OS (\d+)/) || [])[1] ? ` iOS ${ua.match(/OS (\d+)/)[1]}` : ""}` : /Android/.test(ua) ? `Android ${(ua.match(/Android (\d+)/) || ["", ""])[1]}`.trim() : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "Other";
  const b = ua.match(/(SamsungBrowser|Firefox|FxiOS|CriOS|Edg|Chrome|Version)\/(\d+)/g) || [], last = b.find((x) => /Samsung|Firefox|FxiOS|CriOS|Edg/.test(x)) || b[0] || ""; return [os, last.replace("Version", "Safari").replace("FxiOS", "Firefox").replace("CriOS", "Chrome").replace("Edg", "Edge").replace("SamsungBrowser", "Samsung Internet").replace("/", " ")].filter(Boolean).join(", ");
}
export async function appVersion() { try { return (await caches.keys()).find((k) => k.startsWith(CACHE_PREFIX) && !k.startsWith(`${CACHE_PREFIX}scan-`))?.slice(CACHE_PREFIX.length) || "not installed"; } catch (e) { return "not installed"; } }
async function details() {
  const version = await appVersion();
  const err = readJSON("error"); return [["version", "App version", version], ["screen", "Last screen", SCREENS[read("tab")] || "Today"], ["phone", "Phone", phoneName(navigator.userAgent)], ...(err ? [["error", "Last error", `${err.on} ${err.text}`]] : [])];
}
let extra = [], kind = "idea";
const message = () => [`${SETTINGS.name} feedback${kind === "broke" ? ": something broke" : ""}`, $("#fb-text")?.value.trim() || "", extra.filter(([k]) => $(`#fb-${k}`)?.checked).map(([, name, v]) => `${name}: ${v}`).join("\n")].filter(Boolean).join("\n\n");
async function open() {
  extra = await details(); kind = "idea";
  sheet(`<h2>Tell us what you think</h2><div class="chips" role="group" aria-label="What kind?">${[["idea", "An idea"], ["broke", "Something broke"]].map(([k, n]) => `<button class="mini${k === kind ? " on" : ""}" aria-pressed="${k === kind}" data-act="fb-kind" data-v="${k}">${n}</button>`).join("")}</div><label class="field"><span class="field-name">Your words</span><textarea id="fb-text" rows="5" maxlength="2000"></textarea></label>
    <fieldset class="group"><legend>Add these to help us find it</legend>${extra.map(([k, n, v]) => `<label class="pick slim-pick"><input type="checkbox" id="fb-${k}" checked><span><b>${n}</b><small>${esc(v)}</small></span></label>`).join("")}</fieldset><p class="note">Please leave out your name and anything about your health. Nothing is sent from here: you choose where it goes.</p>
    ${navigator.share ? '<button class="btn gold wide" data-act="fb-share">Share it</button>' : ""}${SETTINGS.contact ? '<button class="btn wide" data-act="fb-mail">Email it</button>' : ""}<button class="btn ${navigator.share ? "" : "gold "}wide" data-act="fb-copy">Copy it</button>`, { label: "Feedback", kind: "tall" });
}
const empty = () => { if ($("#fb-text").value.trim()) return false; toast("Write a few words first."); $("#fb-text").focus(); return true; }, done = () => { closeSheet(); toast("Thank you. That helps."); };
on({
  feedback: open, "fb-kind": (d, b) => { kind = d.v; for (const x of b.parentNode.children) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); } },
  "fb-share": async () => { if (empty()) return; try { await navigator.share({ title: `${SETTINGS.name} feedback`, text: message() }); done(); } catch (e) { if (e.name !== "AbortError") toast("That didn't work. Copy it instead."); } },
  "fb-copy": async () => { if (empty()) return; try { await navigator.clipboard.writeText(message()); closeSheet(); toast("Copied. Paste it to whoever sent you the app."); } catch (e) { toast("Your browser blocked the copy. Hold your finger on the text to select it."); } },
  "fb-mail": () => { if (empty()) return; location.href = `mailto:${SETTINGS.contact}?subject=${encodeURIComponent(`${SETTINGS.name} feedback`)}&body=${encodeURIComponent(message())}`; },
});
