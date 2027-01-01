// One backup file with everything in it, and a restore that can always be undone.
import { keys, read, readJSON, write, writeJSON } from "./keys.js";
import { all, keepCopy, keptCopy, replaceLog, STORES } from "./log.js";
import { problems } from "./schema.js";
import { dayOf, daysBetween, today } from "./dates.js";
import { SETTINGS } from "./settings.js";

const FORMAT = 1, APP = "tp";                                    // the app's own mark, so a change of name never breaks an old file
const NOT_COPIED = ["queue", "stamp", "backup", "undo", "testers", "scanTest", "profile.damaged"];   // housekeeping for this phone only
const count = (r) => ({ sessions: r.sessions.length, sets: r.sessions.reduce((n, s) => n + s.sets.length, 0), weighIns: r.measurements.length });
const snapshot = () => ({ records: Object.fromEntries(Object.keys(STORES).map((n) => [n, all(n)])), keys: Object.fromEntries(keys().filter((k) => !NOT_COPIED.includes(k)).map((k) => [k, read(k)])) });

export const counts = () => count(snapshot().records);
export function makeBackup(now = new Date()) { const s = snapshot(); return { app: APP, backupVersion: FORMAT, exportedAt: now.toISOString(), counts: count(s.records), ...s }; }
export const backupName = (now = new Date()) => `${SETTINGS.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-backup-${dayOf(now)}`;

// Looks at a file without changing anything. Says no in plain words, or says what's inside.
export function readBackup(text) {
  const no = (error) => ({ ok: false, error }), name = SETTINGS.name; let j;
  try { j = JSON.parse(text); } catch (e) { return no(`That file isn't a ${name} backup. Look for one called ${backupName().slice(0, -10)} and a date.`); }
  if (!j || typeof j !== "object" || Array.isArray(j)) return no(`That file isn't a ${name} backup.`);
  if (j.app !== APP) return no(j.backupVersion || j.sessions ? "That file came from a different app, so it can't be opened here. Nothing has been changed." : `That file isn't a ${name} backup.`);
  if (j.backupVersion > FORMAT) return no(`This backup was made by a newer ${name}. Close the app, open it again to update, then try once more.`);
  if (!j.records || !Array.isArray(j.records.sessions)) return no("That backup is damaged and can't be read. Nothing has been changed.");
  let left = 0; const records = {};
  for (const [n, schema] of Object.entries(STORES)) { const list = Array.isArray(j.records[n]) ? j.records[n] : []; records[n] = list.filter((r) => !problems(schema, r).length); left += list.length - records[n].length; }
  const saved = Object.fromEntries(Object.entries(j.keys && typeof j.keys === "object" ? j.keys : {}).filter(([k, v]) => typeof v === "string" && !NOT_COPIED.includes(k)));
  return { ok: true, exportedAt: typeof j.exportedAt === "string" ? j.exportedAt : null, counts: count(records), leftOut: left, records, keys: saved };
}

// Anything saved on this phone that the file doesn't know about is left alone.
async function apply(file) { await replaceLog(file.records); for (const [k, v] of Object.entries(file.keys)) write(k, v); }
export async function restoreBackup(file) {
  const before = { ...makeBackup(), undoOf: new Date().toISOString() };
  if (!(await keepCopy(JSON.stringify(before)))) return { ok: false, error: "There's no room to keep a safety copy, so nothing was restored." };
  try { await apply(file); } catch (e) { return { ok: false, error: "The restore didn't work. Everything is as it was." }; }
  return { ok: true, counts: counts() };
}
export async function undoInfo() { const t = await keptCopy(); if (!t) return null; const r = readBackup(t); return r.ok ? { at: r.exportedAt, counts: r.counts } : null; }
export async function undoRestore() {
  const r = readBackup((await keptCopy()) || ""); if (!r.ok) return { ok: false, error: "There's nothing to undo." };
  return restoreBackup(r);                                       // undoing keeps a copy too, so it can be undone back
}

export const noteBackup = () => writeJSON("backup", { lastOn: today() });
export const daysSinceBackup = () => { const b = readJSON("backup"); return b?.lastOn ? Math.max(0, daysBetween(b.lastOn, today())) : null; };   // null means never

// The same file under a name phones will share. Some Android share sheets turn away .json but take .txt.
export function shareable(text, name = backupName()) {
  if (!globalThis.navigator?.share || !navigator.canShare) return null;
  for (const [ext, type] of [[".json", "application/json"], [".txt", "text/plain"]]) { try { const f = new File([text], name + ext, { type }); if (navigator.canShare({ files: [f] })) return f; } catch (e) {} }
  return null;
}
