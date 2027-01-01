// Checks a record against the JSON Schemas in schemas.js and says what's wrong in plain words.
// It knows the keywords those schemas use. The tests fail if a schema uses one it doesn't know.
import { SCHEMAS } from "./schemas.js";

export const KNOWN = ["$id", "$ref", "$defs", "description", "type", "const", "enum", "allOf", "required", "properties", "additionalProperties",
  "items", "minItems", "maxItems", "uniqueItems", "minimum", "maximum", "minLength", "maxLength", "pattern"];

const WORDS = { heightCm: "Height", weightKg: "Weight", born: "Birth month", pct: "Body-fat", days: "Days a week", minutes: "Time each day",
  waist: "Waist", neck: "Neck", hips: "Hips", chest: "Chest", shoulders: "Shoulders", armL: "Left arm", armR: "Right arm", thighL: "Left thigh", thighR: "Right thigh",
  name: "Name", source: "Source", id: "Id", version: "Version", goal: "Goal", kg: "Weight", reps: "Reps", seconds: "Seconds" };
const nameOf = (path) => { const last = String(path[path.length - 1] ?? "This record"); return WORDS[last] || (/^\d+$/.test(last) ? nameOf(path.slice(0, -1)) + " item " + (+last + 1) : last); };

const typeOf = (v) => v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v === "number" && !Number.isFinite(v) ? "nothing" : typeof v;
const fits = (want, v) => { const t = typeOf(v); return want === t || (want === "number" && t === "integer"); };

function find(ref, home) {
  const [id, path] = ref.split("#"), root = id ? SCHEMAS[id] : home;
  if (!root) throw new Error("No schema called " + id);
  return { root, node: (path || "").split("/").filter(Boolean).reduce((o, k) => o?.[k], root) };
}

function walk(s, v, path, home, out) {
  if (!s) throw new Error("Empty schema at " + path.join("."));
  const bad = (message) => out.push({ path: path.join("."), message: `${nameOf(path)} ${message}` });
  if (s.$ref) { const f = find(s.$ref, home); walk(f.node, v, path, f.root, out); }
  for (const part of s.allOf || []) walk(part, v, path, home, out);
  if (s.type) { const want = [].concat(s.type); if (!want.some((w) => fits(w, v))) return bad(v === undefined ? "is missing." : `should be ${want.map((w) => ({ null: "empty", integer: "a whole number", number: "a number", string: "text", array: "a list", object: "a group of values", boolean: "yes or no" })[w]).join(" or ")}.`); }
  if (v === null || v === undefined) return;
  if ("const" in s && v !== s.const) bad(`should be ${s.const}.`);
  if (s.enum && !s.enum.includes(v)) bad(`can't be "${v}".`);
  if (typeof v === "number") {
    if (s.minimum !== undefined && v < s.minimum) bad(`should be ${s.minimum} or more.`);
    if (s.maximum !== undefined && v > s.maximum) bad(`should be ${s.maximum} or less.`);
  }
  if (typeof v === "string") {
    if (s.minLength !== undefined && v.length < s.minLength) bad("is empty.");
    if (s.maxLength !== undefined && v.length > s.maxLength) bad(`is too long. The most is ${s.maxLength} letters.`);
    if (s.pattern && !new RegExp(s.pattern).test(v)) bad("isn't written the way it should be.");
  }
  if (Array.isArray(v)) {
    if (s.minItems !== undefined && v.length < s.minItems) bad(`needs at least ${s.minItems}.`);
    if (s.maxItems !== undefined && v.length > s.maxItems) bad(`can have ${s.maxItems} at most.`);
    if (s.uniqueItems && new Set(v.map((x) => JSON.stringify(x))).size !== v.length) bad("has the same thing twice.");
    if (s.items) v.forEach((x, i) => walk(s.items, x, [...path, i], home, out));
  } else if (typeof v === "object") {
    for (const k of s.required || []) if (v[k] === undefined) out.push({ path: [...path, k].join("."), message: `${nameOf([...path, k])} is missing.` });
    for (const [k, x] of Object.entries(v)) {
      const own = s.properties?.[k];
      if (own) { if (x !== undefined) walk(own, x, [...path, k], home, out); }
      else if (s.additionalProperties === false) out.push({ path: [...path, k].join("."), message: `${nameOf([...path, k])} isn't allowed here.` });
      else if (s.additionalProperties && typeof s.additionalProperties === "object") walk(s.additionalProperties, x, [...path, k], home, out);
    }
  }
}

// An empty list means the record is fine. Each problem has a path for the code and a sentence for the person.
export function problems(id, value) {
  if (!SCHEMAS[id]) throw new Error("No schema called " + id);
  const out = []; walk(SCHEMAS[id], value, [], SCHEMAS[id], out);
  return out.filter((p, i) => out.findIndex((q) => q.path === p.path && q.message === p.message) === i);
}
export const isGood = (id, value) => problems(id, value).length === 0;
