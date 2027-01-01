// Saving and restoring, as sheets over whatever screen is open.
import { esc, on, plural, sheet, closeSheet, toast, icon, $ } from "../ui.js";
import { SETTINGS } from "../settings.js";
import { backupName, counts, makeBackup, noteBackup, readBackup, restoreBackup, shareable, undoInfo, undoRestore } from "../backup.js";
import { newAddress } from "../address.js";

const what = (c) => c.sessions ? `${plural(c.sessions, "session")}, ${plural(c.sets, "set")}` : "No sessions yet, just your answers";
const day = (iso) => { const d = new Date(iso || ""); return isNaN(d) ? "Date unknown" : d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); };
let ready = null, chosen = null, after = () => location.reload();
export const afterRestore = (fn) => { after = fn; };

export function backupSheet() {
  const text = JSON.stringify(makeBackup(), null, 1), name = backupName(); ready = { text, name, file: shareable(text, name) };
  sheet(`<h2>Save a backup</h2><div class="filerow">${icon("file")}<div><strong>${esc(name)}</strong><p class="quiet small">${what(counts())}</p></div></div>
    ${ready.file ? `<p>Tap <strong>Share</strong> and pick somewhere safe, like Google Drive, Files or an email to yourself.</p><button class="btn gold wide" data-act="backup-share">Share</button><button class="btn wide" data-act="backup-download">Save to this phone</button>`
      : `<p>The file lands in your downloads. Copy it somewhere safe, like Google Drive or an email to yourself.</p><button class="btn gold wide" data-act="backup-download">Save the file</button>`}
    <p class="quiet small">It holds everything you've logged and your answers, health ticks included, so keep it somewhere private.</p>`, { label: "Save a backup" });
}
function finished(words) { noteBackup(); closeSheet(); toast(words); document.dispatchEvent(new Event("backed-up")); }
function download({ text, name }) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = name + ".json"; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }

function pickFile() {
  const f = document.createElement("input"); f.type = "file"; f.accept = ".json,.txt,application/json,text/plain"; f.hidden = true; f.id = "pick-backup"; $("#pick-backup")?.remove(); document.body.append(f);
  f.onchange = async () => { let text = ""; try { text = await f.files[0].text(); } catch (e) {} const name = f.files[0]?.name || "The file"; f.remove(); if (text) offer(readBackup(text), name); else toast("That file couldn't be read."); };
  f.click();
}
function offer(r, name) {
  if (!r.ok) return sheet(`<h2>Not that one</h2><p>${esc(r.error)}</p><button class="btn gold wide" data-act="restore-pick">Pick another file</button>`, { label: "That file can't be used" });
  chosen = r; const now = counts();
  sheet(`<h2>Restore this backup?</h2><div class="filerow">${icon("file")}<div><strong>${esc(name)}</strong><p class="quiet small">${esc(day(r.exportedAt))}</p></div></div>
    <p><strong>${what(r.counts)}.</strong>${r.leftOut ? ` ${plural(r.leftOut, "record")} in it couldn't be read and will be left out.` : ""}</p>
    ${now.sessions ? `<p>It replaces what's on this phone now: ${what(now)}. A copy of that is kept, so you can undo this in Settings.</p>` : ""}
    <button class="btn gold wide" data-act="restore-go">Restore it</button><button class="btn wide" data-act="close-sheet">Leave things as they are</button>`, { label: "Restore a backup" });
}

// For someone whose app is still at the old address. Nothing shows while the address is right or not set yet.
export function movedCard() {
  const to = newAddress(); if (!to) return "";
  return `<section class="card"><h2>We've moved</h2><p>${esc(SETTINGS.name)} now lives at <strong>${esc(new URL(to).host)}</strong>. Your log is saved on this phone under the old address, so bring it with you:</p>
    <ol class="steps"><li>Save a backup here.</li><li>Open the new address and add it to your home screen.</li><li>Tap "I have a backup" there and pick the file.</li></ol>
    <button class="btn gold wide" data-act="backup">Save a backup</button><a class="btn wide" href="${esc(to)}">Open the new address</a></section>`;
}
export async function undoRow() { const u = await undoInfo(); return u?.counts.sessions ? `<div class="between"><p class="quiet small">Copy from before your last restore: ${what(u.counts)}</p><button class="btn" data-act="restore-undo">Undo</button></div>` : ""; }

on({
  backup: backupSheet, "restore-pick": pickFile,
  "backup-download": () => { download(ready); finished("Backup saved"); },
  "backup-share": async () => { try { await navigator.share({ files: [ready.file], title: ready.name }); finished("Backup shared"); } catch (e) { if (e?.name === "AbortError") toast("Not shared, so it doesn't count as a backup yet."); else { download(ready); finished("Sharing didn't work, so the file was saved instead"); } } },
  "restore-go": async (d, b) => { b.disabled = true; const r = await restoreBackup(chosen); closeSheet(); if (!r.ok) return toast(r.error); await after(); toast(`Welcome back. ${what(r.counts)}.`); },
  "restore-undo": async (d, b) => { b.disabled = true; const r = await undoRestore(); if (!r.ok) return toast(r.error); await after(); toast("Done. Things are as they were before."); },
});
