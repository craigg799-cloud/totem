// Everything the public app saves on a phone starts with PREFIX: saved settings, the database and the offline files.
// The owner's own app uses a different prefix, so the two can sit on one phone, even at one address, and never meet.
export const PREFIX = "tp.";
export const DB_NAME = "tp";
export const CACHE_PREFIX = "tp-";

// A tiny wrapper round localStorage. Saving can fail (private windows, full storage), so nothing here ever throws.
const box = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
export const read = (key) => { try { return box()?.getItem(PREFIX + key) ?? null; } catch (e) { return null; } };
export function write(key, text) { try { const b = box(); if (!b) return false; b.setItem(PREFIX + key, text); return true; } catch (e) { return false; } }
export function remove(key) { try { box()?.removeItem(PREFIX + key); } catch (e) {} }
export function readJSON(key) { const t = read(key); if (t === null) return undefined; try { return JSON.parse(t); } catch (e) { return undefined; } }
export const writeJSON = (key, value) => write(key, JSON.stringify(value));
// Every key of ours, without the prefix. Keys that belong to anything else are never listed, so they can't be changed by mistake.
export function keys() { const out = []; try { const b = box(); for (let i = 0; i < b.length; i++) { const k = b.key(i); if (k.startsWith(PREFIX)) out.push(k.slice(PREFIX.length)); } } catch (e) {} return out.sort(); }
